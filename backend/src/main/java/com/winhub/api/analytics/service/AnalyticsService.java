package com.winhub.api.analytics.service;

import com.winhub.api.analytics.dto.AnalyticsReportResponse;
import com.winhub.api.analytics.dto.AnalyticsReportResponse.EventAttendancePoint;
import com.winhub.api.analytics.dto.AnalyticsReportResponse.MonthlyRevenuePoint;
import com.winhub.api.analytics.dto.AnalyticsReportResponse.PeakOccupancyPoint;
import com.winhub.api.analytics.dto.AnalyticsReportResponse.ResourceUtilizationPoint;
import com.winhub.api.booking.entity.Booking;
import com.winhub.api.booking.repository.BookingRepository;
import com.winhub.api.event.entity.Event;
import com.winhub.api.event.repository.EventRegistrationRepository;
import com.winhub.api.event.repository.EventRepository;
import com.winhub.api.exception.BadRequestException;
import com.winhub.api.inventory.entity.InventoryItem;
import com.winhub.api.inventory.repository.InventoryItemRepository;
import com.winhub.api.payment.entity.Payment;
import com.winhub.api.payment.repository.PaymentRepository;
import com.winhub.api.space.entity.Space;
import com.winhub.api.space.repository.SpaceRepository;
import com.winhub.api.space.service.SpaceService;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AnalyticsService {

    private static final ZoneId HUB_ZONE = ZoneId.of("Africa/Cairo");
    private static final Set<String> ALLOWED_SPACE_TYPES = Set.of("SHARED_SEAT", "PRIVACY_POD", "MEETING_ROOM");

    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final SpaceRepository spaceRepository;
    private final EventRepository eventRepository;
    private final EventRegistrationRepository eventRegistrationRepository;
    private final InventoryItemRepository inventoryItemRepository;

    public AnalyticsService(BookingRepository bookingRepository,
                            PaymentRepository paymentRepository,
                            SpaceRepository spaceRepository,
                            EventRepository eventRepository,
                            EventRegistrationRepository eventRegistrationRepository,
                            InventoryItemRepository inventoryItemRepository) {
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.spaceRepository = spaceRepository;
        this.eventRepository = eventRepository;
        this.eventRegistrationRepository = eventRegistrationRepository;
        this.inventoryItemRepository = inventoryItemRepository;
    }

    @Transactional(readOnly = true)
    public AnalyticsReportResponse getSnapshot() {
        return getSnapshot(null, null, null);
    }

    @Transactional(readOnly = true)
    public AnalyticsReportResponse getSnapshot(String fromDateRaw, String toDateRaw, String spaceTypeRaw) {
        LocalDate fromDate = parseOptionalDate(fromDateRaw);
        LocalDate toDate = parseOptionalDate(toDateRaw);
        if (fromDate != null && toDate != null && toDate.isBefore(fromDate)) {
            throw new BadRequestException("common.bad_request");
        }
        String spaceTypeFilter = parseOptionalSpaceType(spaceTypeRaw);

        Instant fromInstant = fromDate != null ? fromDate.atStartOfDay(HUB_ZONE).toInstant() : null;
        Instant toInstantExclusive = toDate != null ? toDate.plusDays(1).atStartOfDay(HUB_ZONE).toInstant() : null;

        List<Booking> allBookings = bookingRepository.findAllByOrderByStartTimeDesc();
        List<Booking> activeBookings = allBookings.stream()
                .filter(b -> !"cancelled".equalsIgnoreCase(b.getStatus()))
                .filter(b -> isWithinRange(b.getStartTime(), fromInstant, toInstantExclusive))
                .filter(b -> spaceTypeFilter == null
                        || (b.getSpace() != null
                        && spaceTypeFilter.equals(SpaceService.normalizeSpaceType(b.getSpace().getSpaceType()))))
                .toList();

        List<Payment> completedPayments = paymentRepository.findAllByOrderByPaidAtDesc().stream()
                .filter(p -> "completed".equalsIgnoreCase(p.getStatus()) || "paid".equalsIgnoreCase(p.getStatus()))
                .filter(p -> isWithinRange(p.getPaidAt(), fromInstant, toInstantExclusive))
                .filter(p -> spaceTypeFilter == null
                        || (p.getBooking() != null && p.getBooking().getSpace() != null
                        && spaceTypeFilter.equals(SpaceService.normalizeSpaceType(p.getBooking().getSpace().getSpaceType()))))
                .toList();

        List<Space> allSpaces = spaceRepository.findAllByOrderByIdAsc();
        List<Space> spaces = spaceTypeFilter == null
                ? allSpaces
                : allSpaces.stream()
                        .filter(s -> spaceTypeFilter.equals(SpaceService.normalizeSpaceType(s.getSpaceType())))
                        .toList();

        List<InventoryItem> items = inventoryItemRepository.findAllByOrderByIdAsc();
        List<Event> events = eventRepository.findAllByOrderByEventDateAsc().stream()
                .filter(e -> isWithinRange(e.getEventDate(), fromInstant, toInstantExclusive))
                .toList();

        int totalBookings = activeBookings.size();
        double totalBookingRev = activeBookings.stream()
                .map(Booking::getTotalPrice)
                .filter(p -> p != null)
                .mapToDouble(BigDecimal::doubleValue)
                .sum();

        YearMonth currentMonth = YearMonth.now(HUB_ZONE);
        YearMonth previousMonth = currentMonth.minusMonths(1);
        double currentMonthRev = sumRevenueForMonth(completedPayments, currentMonth);
        double previousMonthRev = sumRevenueForMonth(completedPayments, previousMonth);
        double growthPct = previousMonthRev > 0
                ? Math.round(((currentMonthRev - previousMonthRev) / previousMonthRev) * 1000.0) / 10.0
                : (currentMonthRev > 0 ? 100.0 : 0.0);

        int lowStockCount = (int) items.stream()
                .filter(i -> i.getCurrentQuantity() > 0 && i.getCurrentQuantity() <= i.getMinThreshold())
                .count();
        int outOfStockCount = (int) items.stream()
                .filter(i -> i.getCurrentQuantity() <= 0)
                .count();

        int totalUnits = spaces.stream().mapToInt(s -> s.getCapacity() != null ? s.getCapacity() : 1).sum();
        Instant now = Instant.now();
        int activeOccupiedUnits = (int) activeBookings.stream()
                .filter(b -> "checked_in".equalsIgnoreCase(b.getStatus())
                        || (!b.getStartTime().isAfter(now) && b.getEndTime().isAfter(now)))
                .count();

        List<PeakOccupancyPoint> peakOccupancy = buildPeakOccupancy(activeBookings, Math.max(1, totalUnits));
        List<MonthlyRevenuePoint> monthlySeries = buildMonthlySeries(completedPayments, currentMonth);
        List<ResourceUtilizationPoint> resourceUtilization = buildResourceUtilization(spaces, activeBookings);
        List<EventAttendancePoint> eventAttendance = events.stream()
                .map(evt -> {
                    int reg = (int) eventRegistrationRepository.countByEventIdAndStatusIgnoreCase(evt.getId(), "registered");
                    return new EventAttendancePoint(evt.getTitle(), evt.getTitle(), reg, evt.getCapacity());
                })
                .toList();

        return new AnalyticsReportResponse(
                totalBookings,
                totalBookingRev,
                currentMonthRev,
                growthPct,
                lowStockCount,
                outOfStockCount,
                Math.min(activeOccupiedUnits, totalUnits),
                totalUnits,
                peakOccupancy,
                monthlySeries,
                resourceUtilization,
                eventAttendance
        );
    }

    private double sumRevenueForMonth(List<Payment> payments, YearMonth ym) {
        return payments.stream()
                .filter(p -> p.getPaidAt() != null && YearMonth.from(p.getPaidAt().atZone(HUB_ZONE)).equals(ym))
                .map(Payment::getAmount)
                .filter(a -> a != null)
                .mapToDouble(BigDecimal::doubleValue)
                .sum();
    }

    private List<PeakOccupancyPoint> buildPeakOccupancy(List<Booking> bookings, int totalUnits) {
        LocalDate today = LocalDate.now(HUB_ZONE);
        List<PeakOccupancyPoint> points = new ArrayList<>();
        for (int hour = 9; hour <= 22; hour += 2) {
            final int h = hour;
            long totalAtHour = bookings.stream()
                    .filter(b -> {
                        int sh = b.getStartTime().atZone(HUB_ZONE).getHour();
                        int eh = b.getEndTime().atZone(HUB_ZONE).getHour();
                        return sh <= h && (eh == 0 ? 24 : eh) > h;
                    })
                    .count();
            long todayAtHour = bookings.stream()
                    .filter(b -> b.getStartTime().atZone(HUB_ZONE).toLocalDate().equals(today))
                    .filter(b -> {
                        int sh = b.getStartTime().atZone(HUB_ZONE).getHour();
                        int eh = b.getEndTime().atZone(HUB_ZONE).getHour();
                        return sh <= h && (eh == 0 ? 24 : eh) > h;
                    })
                    .count();
            int pctAll = (int) Math.min(100, Math.round((totalAtHour * 100.0) / totalUnits));
            int pctToday = (int) Math.min(100, Math.round((todayAtHour * 100.0) / totalUnits));
            int h12 = h % 12 == 0 ? 12 : h % 12;
            String en = h12 + (h >= 12 ? " PM" : " AM");
            String ar = h12 + (h >= 12 ? " م" : " ص");
            points.add(new PeakOccupancyPoint(ar, en, pctAll, pctToday));
        }
        return points;
    }

    private List<MonthlyRevenuePoint> buildMonthlySeries(List<Payment> payments, YearMonth current) {
        List<MonthlyRevenuePoint> series = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = current.minusMonths(i);
            double subRev = payments.stream()
                    .filter(p -> p.getSubscription() != null && p.getPaidAt() != null
                            && YearMonth.from(p.getPaidAt().atZone(HUB_ZONE)).equals(ym))
                    .mapToDouble(p -> p.getAmount().doubleValue())
                    .sum();
            double bookRev = payments.stream()
                    .filter(p -> p.getBooking() != null && p.getPaidAt() != null
                            && YearMonth.from(p.getPaidAt().atZone(HUB_ZONE)).equals(ym))
                    .mapToDouble(p -> p.getAmount().doubleValue())
                    .sum();
            String en = ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            String ar = ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.forLanguageTag("ar"));
            series.add(new MonthlyRevenuePoint(ar, en, subRev, bookRev));
        }
        return series;
    }

    private List<ResourceUtilizationPoint> buildResourceUtilization(List<Space> spaces, List<Booking> bookings) {
        int totalBookings = Math.max(1, bookings.size());
        return List.of(
                buildTypeUtil("SHARED_SEAT", "المقاعد المشتركة", "Shared Seats", spaces, bookings, totalBookings),
                buildTypeUtil("PRIVACY_POD", "كبسولات التركيز", "Privacy Pods", spaces, bookings, totalBookings),
                buildTypeUtil("MEETING_ROOM", "غرف الاجتماعات", "Meeting Rooms", spaces, bookings, totalBookings)
        );
    }

    private ResourceUtilizationPoint buildTypeUtil(String type, String nameAr, String nameEn,
                                                   List<Space> spaces, List<Booking> bookings, int totalBookings) {
        int cap = spaces.stream()
                .filter(s -> type.equals(SpaceService.normalizeSpaceType(s.getSpaceType())))
                .mapToInt(s -> s.getCapacity() != null ? s.getCapacity() : 1)
                .sum();
        int count = (int) bookings.stream()
                .filter(b -> type.equals(SpaceService.normalizeSpaceType(b.getSpace().getSpaceType())))
                .count();
        int pct = (int) Math.round((count * 100.0) / totalBookings);
        return new ResourceUtilizationPoint(type, nameAr, nameEn, count, pct, String.valueOf(cap));
    }

    private LocalDate parseOptionalDate(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(raw.trim());
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("common.bad_request");
        }
    }

    private String parseOptionalSpaceType(String raw) {
        if (raw == null || raw.isBlank() || "ALL".equalsIgnoreCase(raw.trim())) {
            return null;
        }
        String normalized = SpaceService.normalizeSpaceType(raw);
        if (!ALLOWED_SPACE_TYPES.contains(normalized)) {
            throw new BadRequestException("common.bad_request");
        }
        return normalized;
    }

    private boolean isWithinRange(Instant instant, Instant fromInclusive, Instant toExclusive) {
        if (instant == null) {
            return fromInclusive == null && toExclusive == null;
        }
        if (fromInclusive != null && instant.isBefore(fromInclusive)) {
            return false;
        }
        if (toExclusive != null && !instant.isBefore(toExclusive)) {
            return false;
        }
        return true;
    }
}
