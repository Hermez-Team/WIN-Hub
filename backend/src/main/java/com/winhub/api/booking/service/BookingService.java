package com.winhub.api.booking.service;

import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.booking.dto.AvailabilityResponse;
import com.winhub.api.booking.dto.BookingRequest;
import com.winhub.api.booking.dto.BookingResponse;
import com.winhub.api.booking.entity.Booking;
import com.winhub.api.booking.repository.BookingRepository;
import com.winhub.api.checkin.dto.QrTokenResponse;
import com.winhub.api.checkin.service.QrTokenService;
import com.winhub.api.common.QrCodeUtil;
import com.winhub.api.exception.BadRequestException;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.exception.ResourceNotFoundException;
import com.winhub.api.payment.entity.Payment;
import com.winhub.api.payment.entity.Subscription;
import com.winhub.api.payment.repository.PaymentRepository;
import com.winhub.api.payment.repository.SubscriptionRepository;
import com.winhub.api.security.Role;
import com.winhub.api.space.entity.Space;
import com.winhub.api.space.repository.SpaceRepository;
import com.winhub.api.space.service.SpaceService;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {

    private static final ZoneId HUB_ZONE = ZoneId.of("Africa/Cairo");
    private static final int OPEN_HOUR = 9;
    private static final int CLOSE_HOUR = 24;
    private static final List<String> EXCLUDED_STATUSES = List.of("cancelled");

    private static final Map<String, Set<String>> VALID_TRANSITIONS = Map.of(
            "PENDING_PAYMENT", Set.of("CONFIRMED", "CANCELLED"),
            "CONFIRMED", Set.of("CHECKED_IN", "CANCELLED"),
            "CHECKED_IN", Set.of("COMPLETED"),
            "COMPLETED", Set.of(),
            "CANCELLED", Set.of()
    );

    private final BookingRepository bookingRepository;
    private final SpaceRepository spaceRepository;
    private final UserRepository userRepository;
    private final PaymentRepository paymentRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PricingService pricingService;
    private final QrTokenService qrTokenService;

    public BookingService(BookingRepository bookingRepository,
                          SpaceRepository spaceRepository,
                          UserRepository userRepository,
                          PaymentRepository paymentRepository,
                          SubscriptionRepository subscriptionRepository,
                          PricingService pricingService,
                          QrTokenService qrTokenService) {
        this.bookingRepository = bookingRepository;
        this.spaceRepository = spaceRepository;
        this.userRepository = userRepository;
        this.paymentRepository = paymentRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.pricingService = pricingService;
        this.qrTokenService = qrTokenService;
    }

    @Transactional(readOnly = true)
    public AvailabilityResponse getAvailability(String rawSpaceType, String dateStr) {
        String spaceType = SpaceService.normalizeSpaceType(rawSpaceType);
        LocalDate date = parseDate(dateStr);

        List<Space> matchingSpaces = findAvailableSpacesByType(spaceType);
        if (matchingSpaces.isEmpty()) {
            return new AvailabilityResponse(spaceType, date.toString(), List.of());
        }

        int totalCapacity = matchingSpaces.stream()
                .mapToInt(s -> s.getCapacity() != null ? s.getCapacity() : 1)
                .sum();
        List<Integer> spaceIds = matchingSpaces.stream().map(Space::getId).toList();

        Instant dayStart = date.atTime(OPEN_HOUR, 0).atZone(HUB_ZONE).toInstant();
        Instant dayEnd = date.plusDays(1).atStartOfDay(HUB_ZONE).toInstant();

        List<Booking> bookings = bookingRepository.findOverlappingBookings(
                spaceIds, EXCLUDED_STATUSES, dayStart, dayEnd);

        List<Integer> bookedHours = new ArrayList<>();
        for (int hour = OPEN_HOUR; hour < CLOSE_HOUR; hour++) {
            Instant slotStart = date.atTime(hour, 0).atZone(HUB_ZONE).toInstant();
            Instant slotEnd = slotStart.plus(Duration.ofHours(1));
            long occupied = bookings.stream()
                    .filter(b -> b.getStartTime().isBefore(slotEnd) && b.getEndTime().isAfter(slotStart))
                    .count();
            if (occupied >= totalCapacity) {
                bookedHours.add(hour);
            }
        }

        return new AvailabilityResponse(spaceType, date.toString(), bookedHours);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listAll() {
        return bookingRepository.findAllByOrderByStartTimeDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listByUser(String authenticatedIdentifier, Integer targetUserId) {
        User actor = findUserByIdentifier(authenticatedIdentifier);
        boolean isPrivileged = actor.getRole() == Role.ADMIN || actor.getRole() == Role.STAFF;
        if (!isPrivileged && !Objects.equals(actor.getId(), targetUserId)) {
            throw new AccessDeniedException("Cannot view another user's bookings");
        }
        return bookingRepository.findByUserIdOrderByStartTimeDesc(targetUserId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public BookingResponse createBooking(String authenticatedIdentifier, BookingRequest request) {
        User actor = findUserByIdentifier(authenticatedIdentifier);
        User bookingOwner = resolveBookingOwner(actor, request.getUserId());

        String spaceType = SpaceService.normalizeSpaceType(request.getSpaceType());
        LocalDate date = parseDate(request.getBookingDate());
        int startHour = request.getStartHour();
        int durationHours = request.getDurationHours();
        int endHour = startHour + durationHours;

        if (startHour < OPEN_HOUR || endHour > CLOSE_HOUR) {
            throw new BadRequestException("booking.invalid_time_range");
        }

        Instant startTime = date.atTime(startHour, 0).atZone(HUB_ZONE).toInstant();
        Instant endTime = startTime.plus(Duration.ofHours(durationHours));

        List<Space> candidates = findAvailableSpacesByType(spaceType);
        if (candidates.isEmpty()) {
            throw new ResourceNotFoundException("space.unavailable");
        }

        Space chosenSpace = null;
        for (Space candidate : candidates) {
            // FR-202: Lock the Space row in DB order (id ASC) to prevent concurrent overbooking races
            Space lockedSpace = spaceRepository.findByIdForUpdate(candidate.getId()).orElse(null);
            if (lockedSpace == null || !"available".equalsIgnoreCase(lockedSpace.getStatus())) {
                continue;
            }
            int cap = lockedSpace.getCapacity() != null ? lockedSpace.getCapacity() : 1;
            long overlapping = bookingRepository.countActiveOverlappingForSpace(lockedSpace.getId(), startTime, endTime);
            if (overlapping < cap) {
                chosenSpace = lockedSpace;
                break;
            }
        }
        if (chosenSpace == null) {
            throw new ConflictException("booking.slot_conflict");
        }

        Optional<Subscription> activeSubOpt = findActiveSubscription(bookingOwner.getId());
        String activeTier = activeSubOpt
                .map(Subscription::getPlan)
                .map(p -> p.getPlanName() != null ? p.getPlanName().trim().toUpperCase(Locale.ROOT) : null)
                .orElse(null);
        int availableSubHours = computeRemainingSubscriptionSeatHours(bookingOwner.getId());
        int availablePodBonusHours = computeRemainingPodBonusHours(bookingOwner.getId(), activeSubOpt.orElse(null));
        boolean wantsSubHours = request.isUseSubscriptionHours()
                || "SUBSCRIPTION".equalsIgnoreCase(request.getPaymentMethod());
        PricingService.PriceCalculation pricing = pricingService.calculate(
                chosenSpace, durationHours, wantsSubHours, availableSubHours, activeTier, availablePodBonusHours);

        String method = normalizePaymentMethod(request.getPaymentMethod());
        if (pricing.subscriptionHoursUsed() > 0) {
            method = "SUBSCRIPTION";
        }

        boolean isWalkInStaffCash = (actor.getRole() == Role.STAFF || actor.getRole() == Role.ADMIN)
                && "CASH".equals(method);
        boolean autoConfirmed = pricing.subscriptionHoursUsed() > 0 || isWalkInStaffCash;

        Booking booking = new Booking();
        booking.setUser(bookingOwner);
        booking.setSpace(chosenSpace);
        booking.setStartTime(startTime);
        booking.setEndTime(endTime);
        booking.setTotalPrice(pricing.totalPrice());
        booking.setStatus(autoConfirmed ? "confirmed" : "pending");
        // FR-301: Only issue a signed session-window QR token upon confirmation
        booking.setEntryQrToken(autoConfirmed
                ? qrTokenService.generateEntryToken(bookingOwner.getId(), chosenSpace.getId(), startTime, endTime)
                : qrTokenService.generatePendingPlaceholder());

        Booking saved = bookingRepository.save(booking);

        Payment payment = new Payment();
        payment.setBooking(saved);
        payment.setAmount(pricing.totalPrice());
        payment.setMethod(method);
        payment.setStatus(autoConfirmed ? "completed" : "pending");
        paymentRepository.save(payment);

        return toResponse(saved, payment);
    }

    @Transactional
    public BookingResponse completePayment(String authenticatedIdentifier, Integer bookingId) {
        User actor = findUserByIdentifier(authenticatedIdentifier);
        Booking booking = findBookingWithDetails(bookingId);
        enforceBookingAccess(actor, booking);

        String currentApiStatus = toApiBookingStatus(booking.getStatus());
        if (!"PENDING_PAYMENT".equals(currentApiStatus)) {
            throw new ConflictException("common.conflict");
        }

        booking.setStatus("confirmed");
        if (booking.getEntryQrToken() == null || !booking.getEntryQrToken().startsWith("WINQR.")) {
            booking.setEntryQrToken(qrTokenService.generateEntryToken(
                    booking.getUser().getId(),
                    booking.getSpace().getId(),
                    booking.getStartTime(),
                    booking.getEndTime()));
        }
        Booking saved = bookingRepository.save(booking);

        Payment payment = paymentRepository.findFirstByBookingIdOrderByPaidAtDesc(saved.getId())
                .orElseGet(() -> {
                    Payment p = new Payment();
                    p.setBooking(saved);
                    p.setAmount(saved.getTotalPrice());
                    p.setMethod("WALLET");
                    return p;
                });
        payment.setStatus("completed");
        payment.setPaidAt(Instant.now());
        Payment savedPayment = paymentRepository.save(payment);

        return toResponse(saved, savedPayment);
    }

    @Transactional
    public BookingResponse updateStatus(String authenticatedIdentifier, Integer bookingId, String targetStatusRaw) {
        User actor = findUserByIdentifier(authenticatedIdentifier);
        Booking booking = findBookingWithDetails(bookingId);
        enforceBookingAccess(actor, booking);

        String targetStatus = targetStatusRaw != null ? targetStatusRaw.trim().toUpperCase(Locale.ROOT) : "";
        String currentStatus = toApiBookingStatus(booking.getStatus());

        if (!VALID_TRANSITIONS.getOrDefault(currentStatus, Set.of()).contains(targetStatus)) {
            throw new ConflictException("common.conflict");
        }

        boolean isPrivileged = actor.getRole() == Role.STAFF || actor.getRole() == Role.ADMIN;
        if (!isPrivileged && !"CANCELLED".equals(targetStatus)) {
            throw new AccessDeniedException("Members may only cancel their own bookings");
        }
        // FR-204: Members must cancel at least 2 hours before session start time
        if (!isPrivileged && "CANCELLED".equals(targetStatus)) {
            Instant twoHoursBeforeStart = booking.getStartTime().minus(Duration.ofHours(2));
            if (Instant.now().isAfter(twoHoursBeforeStart)) {
                throw new BadRequestException("booking.invalid_time_range");
            }
        }

        booking.setStatus(toDbBookingStatus(targetStatus));
        if ("CONFIRMED".equals(targetStatus)
                && (booking.getEntryQrToken() == null || !booking.getEntryQrToken().startsWith("WINQR."))) {
            booking.setEntryQrToken(qrTokenService.generateEntryToken(
                    booking.getUser().getId(),
                    booking.getSpace().getId(),
                    booking.getStartTime(),
                    booking.getEndTime()));
        }
        if ("CHECKED_IN".equals(targetStatus) && booking.getCheckedInAt() == null) {
            booking.setCheckedInAt(Instant.now());
            booking.setCheckinMethod("MANUAL");
        } else if ("COMPLETED".equals(targetStatus) && booking.getCheckedOutAt() == null) {
            booking.setCheckedOutAt(Instant.now());
        } else if ("CANCELLED".equals(targetStatus)) {
            paymentRepository.findFirstByBookingIdOrderByPaidAtDesc(booking.getId()).ifPresent(p -> {
                if ("completed".equalsIgnoreCase(p.getStatus())) {
                    p.setStatus("refunded");
                    paymentRepository.save(p);
                } else if ("pending".equalsIgnoreCase(p.getStatus())) {
                    p.setStatus("cancelled");
                    paymentRepository.save(p);
                }
            });
        }

        Booking saved = bookingRepository.save(booking);
        return toResponse(saved);
    }

    @Transactional
    public BookingResponse lookupAndCheckIn(String queryRaw) {
        if (queryRaw == null || queryRaw.isBlank()) {
            throw new BadRequestException("validation.required");
        }
        String query = queryRaw.trim();
        boolean isQrScan = query.startsWith("WINQR.");

        if (isQrScan && !qrTokenService.verifyEntryToken(query)) {
            throw new BadRequestException("checkin.qr.invalid");
        }

        Booking booking = findBookingForCheckIn(query)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        String currentStatus = toApiBookingStatus(booking.getStatus());
        if ("PENDING_PAYMENT".equals(currentStatus)) {
            throw new BadRequestException("payment.failed");
        }
        if (!"CONFIRMED".equals(currentStatus)) {
            throw new ConflictException("common.conflict");
        }

        booking.setStatus("checked_in");
        booking.setCheckedInAt(Instant.now());
        booking.setCheckinMethod(isQrScan ? "QR" : "MANUAL");

        Booking saved = bookingRepository.save(booking);
        return toResponse(saved);
    }

    @Transactional
    public BookingResponse checkOut(Integer bookingId) {
        Booking booking = findBookingWithDetails(bookingId);
        String currentStatus = toApiBookingStatus(booking.getStatus());
        if (!"CHECKED_IN".equals(currentStatus)) {
            throw new ConflictException("common.conflict");
        }
        booking.setStatus("completed");
        booking.setCheckedOutAt(Instant.now());
        return toResponse(bookingRepository.save(booking));
    }

    @Transactional(readOnly = true)
    public QrTokenResponse getBookingQr(String authenticatedIdentifier, Integer bookingId) {
        User actor = findUserByIdentifier(authenticatedIdentifier);
        Booking booking = findBookingWithDetails(bookingId);
        enforceBookingAccess(actor, booking);

        String apiStatus = toApiBookingStatus(booking.getStatus());
        if ("PENDING_PAYMENT".equals(apiStatus) || "CANCELLED".equals(apiStatus)
                || booking.getEntryQrToken() == null || !booking.getEntryQrToken().startsWith("WINQR.")) {
            throw new BadRequestException("checkin.qr.invalid");
        }

        String qrBase64 = QrCodeUtil.generateBase64Png(booking.getEntryQrToken());
        return new QrTokenResponse(
                String.valueOf(booking.getId()),
                formatBookingRef(booking.getId()),
                booking.getEntryQrToken(),
                qrBase64,
                apiStatus
        );
    }

    @Transactional
    public BookingResponse submitRating(String authenticatedIdentifier,
                                        Integer bookingId,
                                        int rating,
                                        String comment) {
        User actor = findUserByIdentifier(authenticatedIdentifier);
        Booking booking = findBookingWithDetails(bookingId);
        if (!Objects.equals(actor.getId(), booking.getUser().getId()) && actor.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only the booking owner may submit a rating");
        }
        if (!"COMPLETED".equals(toApiBookingStatus(booking.getStatus()))) {
            throw new BadRequestException("common.bad_request");
        }
        if (rating < 1 || rating > 5) {
            throw new BadRequestException("common.bad_request");
        }

        booking.setRating((byte) rating);
        booking.setFeedbackComment(comment != null && !comment.isBlank() ? comment.trim() : null);
        return toResponse(bookingRepository.save(booking));
    }

    public int computeRemainingSubscriptionSeatHours(Integer userId) {
        Optional<Subscription> activeSubOpt = findActiveSubscription(userId);
        if (activeSubOpt.isEmpty()) {
            return 0;
        }
        Subscription sub = activeSubOpt.get();
        int totalIncluded = sub.getPlan() != null && sub.getPlan().getIncludedSeatHours() != null
                ? sub.getPlan().getIncludedSeatHours()
                : 0;
        if (totalIncluded <= 0 || sub.getStartDate() == null || sub.getEndDate() == null) {
            return totalIncluded;
        }
        int usedHours = countSubscriptionHoursUsedInPeriod(userId, sub, "SHARED_SEAT");
        return Math.max(0, totalIncluded - usedHours);
    }

    private Optional<Subscription> findActiveSubscription(Integer userId) {
        return subscriptionRepository
                .findFirstByUserIdAndStatusIgnoreCaseOrderByEndDateDesc(userId, "active")
                .filter(sub -> sub.getEndDate() == null || !sub.getEndDate().isBefore(LocalDate.now(HUB_ZONE)));
    }

    private int computeRemainingPodBonusHours(Integer userId, Subscription sub) {
        if (sub == null || sub.getPlan() == null || sub.getStartDate() == null || sub.getEndDate() == null) {
            return 0;
        }
        int bonusTotal = PricingService.podBonusHoursForTier(sub.getPlan().getPlanName());
        if (bonusTotal <= 0) {
            return 0;
        }
        int usedPodHours = countSubscriptionHoursUsedInPeriod(userId, sub, "PRIVACY_POD");
        return Math.max(0, bonusTotal - usedPodHours);
    }

    private int countSubscriptionHoursUsedInPeriod(Integer userId, Subscription sub, String targetSpaceType) {
        Instant periodStart = sub.getStartDate().atStartOfDay(HUB_ZONE).toInstant();
        Instant periodEnd = sub.getEndDate().plusDays(1).atStartOfDay(HUB_ZONE).toInstant();
        return bookingRepository.findByUserIdOrderByStartTimeDesc(userId).stream()
                .filter(b -> !"cancelled".equalsIgnoreCase(b.getStatus()))
                .filter(b -> b.getSpace() != null
                        && targetSpaceType.equals(SpaceService.normalizeSpaceType(b.getSpace().getSpaceType())))
                .filter(b -> !b.getStartTime().isBefore(periodStart) && b.getStartTime().isBefore(periodEnd))
                .filter(b -> b.getTotalPrice() != null && b.getTotalPrice().compareTo(BigDecimal.ZERO) == 0)
                .mapToInt(b -> (int) Math.max(1, Duration.between(b.getStartTime(), b.getEndTime()).toHours()))
                .sum();
    }

    private Optional<Booking> findBookingForCheckIn(String query) {
        Optional<Booking> byQr = bookingRepository.findByEntryQrToken(query);
        if (byQr.isPresent()) {
            return byQr;
        }
        String normalizedRef = query.toUpperCase(Locale.ROOT);
        if (normalizedRef.startsWith("WIN-BK-")) {
            try {
                Integer id = Integer.parseInt(normalizedRef.substring("WIN-BK-".length()));
                return bookingRepository.findWithDetailsById(id);
            } catch (NumberFormatException ignored) {
                // Fall through to member lookup
            }
        } else if (query.matches("^\\d+$")) {
            Optional<Booking> byId = bookingRepository.findWithDetailsById(Integer.parseInt(query));
            if (byId.isPresent()) {
                return byId;
            }
        }
        List<Booking> memberBookings = bookingRepository.findByMemberLookup(query);
        return memberBookings.stream()
                .filter(b -> "CONFIRMED".equals(toApiBookingStatus(b.getStatus())))
                .findFirst()
                .or(() -> memberBookings.stream().findFirst());
    }

    private List<Space> findAvailableSpacesByType(String normalizedSpaceType) {
        return spaceRepository.findAllByOrderByIdAsc().stream()
                .filter(s -> "available".equalsIgnoreCase(s.getStatus()))
                .filter(s -> normalizedSpaceType.equals(SpaceService.normalizeSpaceType(s.getSpaceType())))
                .toList();
    }

    private User resolveBookingOwner(User actor, String requestedUserId) {
        boolean isPrivileged = actor.getRole() == Role.STAFF || actor.getRole() == Role.ADMIN;
        if (isPrivileged && requestedUserId != null && requestedUserId.matches("^\\d+$")) {
            return userRepository.findById(Integer.parseInt(requestedUserId)).orElse(actor);
        }
        return actor;
    }

    private User findUserByIdentifier(String identifier) {
        return userRepository.findByEmailIgnoreCaseOrPhone(identifier, identifier)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));
    }

    private Booking findBookingWithDetails(Integer bookingId) {
        return bookingRepository.findWithDetailsById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));
    }

    private void enforceBookingAccess(User actor, Booking booking) {
        boolean isPrivileged = actor.getRole() == Role.STAFF || actor.getRole() == Role.ADMIN;
        if (!isPrivileged && !Objects.equals(actor.getId(), booking.getUser().getId())) {
            throw new AccessDeniedException("Cannot access another user's booking");
        }
    }

    private LocalDate parseDate(String dateStr) {
        try {
            return LocalDate.parse(dateStr.trim());
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("common.bad_request");
        }
    }

    private String normalizePaymentMethod(String raw) {
        if (raw == null) {
            return "WALLET";
        }
        String upper = raw.trim().toUpperCase(Locale.ROOT);
        return "MOBILE_WALLET".equals(upper) ? "WALLET" : upper;
    }

    public static String toApiBookingStatus(String dbStatus) {
        if (dbStatus == null) {
            return "PENDING_PAYMENT";
        }
        return switch (dbStatus.trim().toLowerCase(Locale.ROOT)) {
            case "pending", "pending_payment" -> "PENDING_PAYMENT";
            case "confirmed" -> "CONFIRMED";
            case "checked_in" -> "CHECKED_IN";
            case "completed" -> "COMPLETED";
            case "cancelled" -> "CANCELLED";
            default -> dbStatus.trim().toUpperCase(Locale.ROOT);
        };
    }

    private String toDbBookingStatus(String apiStatus) {
        return switch (apiStatus) {
            case "PENDING_PAYMENT" -> "pending";
            case "CONFIRMED" -> "confirmed";
            case "CHECKED_IN" -> "checked_in";
            case "COMPLETED" -> "completed";
            case "CANCELLED" -> "cancelled";
            default -> apiStatus.toLowerCase(Locale.ROOT);
        };
    }

    private String formatBookingRef(Integer bookingId) {
        return String.format("WIN-BK-%04d", bookingId != null ? bookingId : 0);
    }

    private BookingResponse toResponse(Booking booking) {
        Payment payment = paymentRepository.findFirstByBookingIdOrderByPaidAtDesc(booking.getId()).orElse(null);
        return toResponse(booking, payment);
    }

    private BookingResponse toResponse(Booking booking, Payment payment) {
        ZonedDateTime startZdt = booking.getStartTime().atZone(HUB_ZONE);
        ZonedDateTime endZdt = booking.getEndTime().atZone(HUB_ZONE);
        int startHour = startZdt.getHour();
        int durationHours = (int) Math.max(1, Duration.between(booking.getStartTime(), booking.getEndTime()).toHours());
        int endHour = startHour + durationHours;

        Space space = booking.getSpace();
        User user = booking.getUser();
        String spaceType = SpaceService.normalizeSpaceType(space.getSpaceType());

        BigDecimal baseTotal = (space.getHourlyRate() != null ? space.getHourlyRate() : BigDecimal.ZERO)
                .multiply(BigDecimal.valueOf(durationHours));
        boolean paidBySubscription = payment != null && "SUBSCRIPTION".equalsIgnoreCase(payment.getMethod());
        BigDecimal bundleSavings = paidBySubscription
                ? BigDecimal.ZERO
                : baseTotal.subtract(booking.getTotalPrice()).max(BigDecimal.ZERO);

        String paymentMethod = payment != null ? normalizePaymentMethod(payment.getMethod()) : "WALLET";
        String paymentStatus = resolveApiPaymentStatus(payment, paidBySubscription);
        String paymentRef = payment != null
                ? String.format("PAY-%05d", payment.getId())
                : formatBookingRef(booking.getId());

        String apiStatus = toApiBookingStatus(booking.getStatus());
        String visibleQrToken = ("PENDING_PAYMENT".equals(apiStatus)
                || booking.getEntryQrToken() == null
                || !booking.getEntryQrToken().startsWith("WINQR."))
                ? ""
                : booking.getEntryQrToken();

        return new BookingResponse(
                String.valueOf(booking.getId()),
                formatBookingRef(booking.getId()),
                String.valueOf(user.getId()),
                user.getFullName(),
                user.getPhone() != null ? user.getPhone() : "",
                spaceType,
                space.getSpaceName(),
                startZdt.toLocalDate().toString(),
                startHour,
                durationHours,
                String.format("%02d:00", startHour),
                String.format("%02d:00", endHour),
                booking.getTotalPrice(),
                bundleSavings,
                paidBySubscription ? durationHours : 0,
                paymentMethod,
                paymentStatus,
                paymentRef,
                apiStatus,
                visibleQrToken,
                booking.getRating() != null ? booking.getRating().intValue() : null,
                booking.getFeedbackComment(),
                booking.getStartTime().toString()
        );
    }

    private String resolveApiPaymentStatus(Payment payment, boolean paidBySubscription) {
        if (paidBySubscription) {
            return "SUBSCRIPTION_DEDUCTED";
        }
        if (payment == null || payment.getStatus() == null) {
            return "PENDING";
        }
        return switch (payment.getStatus().trim().toLowerCase(Locale.ROOT)) {
            case "completed", "paid" -> "PAID";
            case "refunded" -> "REFUNDED";
            default -> "PENDING";
        };
    }
}
