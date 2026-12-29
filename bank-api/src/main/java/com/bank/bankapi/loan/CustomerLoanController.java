package com.bank.bankapi.loan;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/loans")
public class CustomerLoanController {

    private final LoanService loanService;

    public CustomerLoanController(LoanService loanService) {
        this.loanService = loanService;
    }

    @GetMapping("/my")
    public List<LoanResponse> myLoans(Authentication authentication) {
        return loanService.listAllocatedForCustomer(authentication.getName());
    }
}