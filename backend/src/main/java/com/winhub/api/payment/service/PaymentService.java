package com.winhub.api.payment.service;

import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.exception.ResourceNotFoundException;
import com.winhub.api.payment.dto.PaymentResponse;
import com.winhub.api.payment.entity.Payment;
import com.winhub.api.payment.repository.PaymentRepository;
import com.winhub.api.security.Role;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;

    public PaymentService(PaymentRepository paymentRepository, UserRepository userRepository) {
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> listMyReceipts(String authenticatedIdentifier) {
        User user = userRepository.findByEmailIgnoreCaseOrPhone(authenticatedIdentifier, authenticatedIdentifier)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));
        return paymentRepository.findByUserIdOrderByPaidAtDesc(user.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PaymentResponse getPaymentById(String authenticatedIdentifier, Integer paymentId) {
        User actor = userRepository.findByEmailIgnoreCaseOrPhone(authenticatedIdentifier, authenticatedIdentifier)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));
        Payment payment = paymentRepository.findWithDetailsById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        Integer ownerId = null;
        if (payment.getBooking() != null && payment.getBooking().getUser() != null) {
            ownerId = payment.getBooking().getUser().getId();
        } else if (payment.getSubscription() != null && payment.getSubscription().getUser() != null) {
            ownerId = payment.getSubscription().getUser().getId();
        }

        boolean isPrivileged = actor.getRole() == Role.ADMIN || actor.getRole() == Role.STAFF;
        if (!isPrivileged && !Objects.equals(actor.getId(), ownerId)) {
            throw new AccessDeniedException("Cannot view another user's payment");
        }
        return toResponse(payment);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> listAll() {
        return paymentRepository.findAllByOrderByPaidAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    private PaymentResponse toResponse(Payment payment) {
        boolean isBooking = payment.getBooking() != null;
        String targetType = isBooking ? "BOOKING" : "SUBSCRIPTION";
        String targetId = isBooking
                ? String.valueOf(payment.getBooking().getId())
                : (payment.getSubscription() != null ? String.valueOf(payment.getSubscription().getId()) : "");

        return new PaymentResponse(
                String.valueOf(payment.getId()),
                String.format("RCPT-%06d", payment.getId()),
                targetType,
                targetId,
                payment.getAmount(),
                "EGP",
                payment.getMethod() != null ? payment.getMethod().toUpperCase(Locale.ROOT) : "WALLET",
                payment.getStatus() != null ? payment.getStatus().toUpperCase(Locale.ROOT) : "COMPLETED",
                payment.getPaidAt() != null ? payment.getPaidAt().toString() : ""
        );
    }
}
