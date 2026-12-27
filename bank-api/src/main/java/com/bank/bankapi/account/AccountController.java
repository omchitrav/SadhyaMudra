package com.bank.bankapi.account;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.bank.bankapi.customer.Customer;
import com.bank.bankapi.customer.CustomerRepository;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private final AccountRepository accounts;
    private final CustomerRepository customers;

    public AccountController(AccountRepository accounts, CustomerRepository customers) {
        this.accounts = accounts;
        this.customers = customers;
    }

    @PostMapping
    public ResponseEntity<?> createAccount(@Valid @RequestBody CreateAccountRequest request) {
        var customer = customers.findById(request.customerId()).orElse(null);
        if (customer == null) {
            return ResponseEntity.notFound().build();
        }

        String accountNumber = UUID.randomUUID().toString().replace("-", "").substring(0, 12);

        Account saved = accounts.save(new Account(
                accountNumber,
                request.accountType(),
                request.currency(),
                customer
        ));

        return ResponseEntity.ok(saved);
    }

    @GetMapping("/customer/{customerId}")
    public List<Account> listCustomerAccounts(@PathVariable Long customerId) {
        return accounts.findByCustomer_Id(customerId);
    }
    
    @GetMapping("/my")
    public List<Account> myAccounts(Authentication authentication) {
        Customer customer = customers.findByUsername(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Customer not found"));

        return accounts.findByCustomer_Username(customer.getUsername());
    }
}