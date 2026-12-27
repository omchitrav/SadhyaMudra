package com.bank.bankapi.transaction;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.bank.bankapi.account.Account;
import com.bank.bankapi.account.AccountRepository;
import com.bank.bankapi.customer.Customer;
import com.bank.bankapi.customer.CustomerRepository;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/accounts/my/{accountId}/transactions")
public class CustomerMoneyMovementController {

    private final CustomerRepository customers;
    private final AccountRepository accounts;
    private final MoneyMovementService moneyMovement;

    public CustomerMoneyMovementController(
            CustomerRepository customers,
            AccountRepository accounts,
            MoneyMovementService moneyMovement) {
        this.customers = customers;
        this.accounts = accounts;
        this.moneyMovement = moneyMovement;
    }

    private Customer currentCustomer(Authentication authentication) {
        return customers.findByUsername(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Customer not found"));
    }

    private Account ownedAccount(Long accountId, Long customerId) {
        Account account = accounts.findById(accountId)
                .orElseThrow(() -> new IllegalArgumentException("Account not found"));

        if (!account.getCustomerId().equals(customerId)) {
            throw new IllegalArgumentException("Account not found");
        }

        return account;
    }

    @PostMapping("/deposit")
    public AccountTransaction deposit(
            @PathVariable Long accountId,
            @Valid @RequestBody MoneyMovementRequest request,
            Authentication authentication) {
        Customer customer = currentCustomer(authentication);
        ownedAccount(accountId, customer.getId());
        return moneyMovement.moveMoney(accountId, request.amount(), "DEPOSIT");
    }

    @PostMapping("/withdraw")
    public AccountTransaction withdraw(
            @PathVariable Long accountId,
            @Valid @RequestBody MoneyMovementRequest request,
            Authentication authentication) {
        Customer customer = currentCustomer(authentication);
        ownedAccount(accountId, customer.getId());
        return moneyMovement.moveMoney(accountId, request.amount(), "WITHDRAWAL");
    }

    @PostMapping("/transfer")
    public AccountTransaction transfer(
            @PathVariable Long accountId,
            @Valid @RequestBody TransferRequest request,
            Authentication authentication) {
        Customer customer = currentCustomer(authentication);
        ownedAccount(accountId, customer.getId());
        ownedAccount(request.destinationAccountId(), customer.getId());

        return moneyMovement.transfer(
                accountId,
                request.destinationAccountId(),
                request.amount());
    }
}