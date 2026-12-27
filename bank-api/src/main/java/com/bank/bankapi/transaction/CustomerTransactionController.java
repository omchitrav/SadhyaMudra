package com.bank.bankapi.transaction;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.bank.bankapi.account.AccountRepository;
import com.bank.bankapi.customer.Customer;
import com.bank.bankapi.customer.CustomerRepository;

@RestController
@RequestMapping("/api/accounts/my/{accountId}/transactions")
public class CustomerTransactionController {

    private final CustomerRepository customers;
    private final AccountRepository accounts;
    private final AccountTransactionRepository transactions;

    public CustomerTransactionController(
            CustomerRepository customers,
            AccountRepository accounts,
            AccountTransactionRepository transactions) {
        this.customers = customers;
        this.accounts = accounts;
        this.transactions = transactions;
    }

    @GetMapping
    public List<AccountTransaction> history(
            @PathVariable Long accountId,
            Authentication authentication) {

        Customer customer = customers.findByUsername(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Customer not found"));

        boolean owned = accounts.findById(accountId)
                .map(account -> account.getCustomerId().equals(customer.getId()))
                .orElse(false);

        if (!owned) {
            throw new IllegalArgumentException("Account not found");
        }

        return transactions.findByAccount_IdOrderByCreatedAtDesc(accountId);
    }
}