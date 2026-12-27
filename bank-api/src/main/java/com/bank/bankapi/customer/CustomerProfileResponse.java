package com.bank.bankapi.customer;

import java.time.Instant;

public record CustomerProfileResponse(
        Long id,
        String username,
        String phoneNumber,
        String fullName,
        String email,
        Instant createdAt
) {
    public static CustomerProfileResponse from(Customer customer) {
        return new CustomerProfileResponse(
                customer.getId(),
                customer.getUsername(),
                customer.getPhoneNumber(),
                customer.getFullName(),
                customer.getEmail(),
                customer.getCreatedAt()
        );
    }
}