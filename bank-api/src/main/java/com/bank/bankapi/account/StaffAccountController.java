package com.bank.bankapi.account;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/staff/accounts")
public class StaffAccountController {

    private final AccountRepository accounts;

    public StaffAccountController(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @GetMapping
    public List<Account> listAccounts() {
        return accounts.findAll();
    }
}