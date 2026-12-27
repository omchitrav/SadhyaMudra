package com.bank.bankapi.customer;

import java.net.URI;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerRepository customers;
    private final PasswordEncoder passwordEncoder;

    public CustomerController(
            CustomerRepository customers,
            PasswordEncoder passwordEncoder) {
        this.customers = customers;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    public List<CustomerProfileResponse> listCustomers() {
        return customers.findAll().stream()
                .map(CustomerProfileResponse::from)
                .toList();
    }

    @PostMapping
    public ResponseEntity<?> createCustomer(
            @Valid @RequestBody CreateCustomerRequest request) {
        String email = request.email().trim().toLowerCase();
        String username = request.username().trim().toLowerCase();
        String phone = request.phoneNumber().replaceAll("\\D", "");

        if (customers.existsByEmailIgnoreCase(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "A customer with this email already exists"));
        }
        if (customers.existsByUsernameIgnoreCase(username)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "A customer with this username already exists"));
        }
        if (customers.existsByPhoneNumber(phone)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "A customer with this phone number already exists"));
        }

        Customer customer = new Customer(request.fullName().trim(), email);
        customer.setCredentials(username, phone, passwordEncoder.encode(request.password()));
        Customer saved = customers.save(customer);

        return ResponseEntity
                .created(URI.create("/api/customers/" + saved.getId()))
                .body(CustomerProfileResponse.from(saved));
    }
}