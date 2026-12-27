package com.bank.bankapi.transaction;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/accounts/{accountId}/transactions")
public class MoneyMovementController {

    private final MoneyMovementService moneyMovement;
    private final AccountTransactionRepository transactions;

    public MoneyMovementController(
            MoneyMovementService moneyMovement,
            AccountTransactionRepository transactions) {
        this.moneyMovement = moneyMovement;
        this.transactions = transactions;
    }

    @PostMapping("/deposit")
    public AccountTransaction deposit(
            @PathVariable Long accountId,
            @Valid @RequestBody MoneyMovementRequest request) {
        return moneyMovement.moveMoney(accountId, request.amount(), "DEPOSIT");
    }

    @PostMapping("/withdraw")
    public AccountTransaction withdraw(
            @PathVariable Long accountId,
            @Valid @RequestBody MoneyMovementRequest request) {
        return moneyMovement.moveMoney(accountId, request.amount(), "WITHDRAWAL");
    }

    @GetMapping
    public List<AccountTransaction> history(@PathVariable Long accountId) {
        return transactions.findByAccount_IdOrderByCreatedAtDesc(accountId);
    }
    
    @PostMapping("/transfer")
    public AccountTransaction transfer(
            @PathVariable Long accountId,
            @Valid @RequestBody TransferRequest request) {
        return moneyMovement.transfer(
                accountId,
                request.destinationAccountId(),
                request.amount());
    }
}