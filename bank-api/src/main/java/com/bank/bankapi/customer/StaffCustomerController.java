package com.bank.bankapi.customer;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/staff/customers")
@PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
public class StaffCustomerController {

    private final CustomerRepository customers;

    public StaffCustomerController(CustomerRepository customers) {
        this.customers = customers;
    }

    @GetMapping
    public List<CustomerProfileResponse> listCustomers() {
        return customers.findAll().stream()
                .map(CustomerProfileResponse::from)
                .toList();
    }
}