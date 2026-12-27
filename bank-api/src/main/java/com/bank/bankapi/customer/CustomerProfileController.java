package com.bank.bankapi.customer;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/customers")
public class CustomerProfileController {

    private final CustomerRepository customers;

    public CustomerProfileController(CustomerRepository customers) {
        this.customers = customers;
    }

    @GetMapping("/me")
    public CustomerProfileResponse myProfile(Authentication authentication) {
        Customer customer = customers.findByUsername(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Customer not found"));
        return CustomerProfileResponse.from(customer);
    }

    @PatchMapping("/me")
    @Transactional
    public CustomerProfileResponse updateMyProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateCustomerProfileRequest request) {
        Customer customer = customers.findByUsername(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Customer not found"));

        String fullName = request.fullName().trim();
        String email = request.email().trim().toLowerCase();

        if (customers.existsByEmailIgnoreCaseAndIdNot(email, customer.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "A customer with this email already exists");
        }

        customer.updateProfile(fullName, email);
        return CustomerProfileResponse.from(customer);
    }
}