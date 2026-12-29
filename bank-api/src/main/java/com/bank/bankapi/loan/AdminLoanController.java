package com.bank.bankapi.loan;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/loans")
public class AdminLoanController {

    private final LoanService loanService;

    public AdminLoanController(LoanService loanService) {
        this.loanService = loanService;
    }

    public record RejectBody(String reason) {}

    @PostMapping("/{id}/approve")
    public LoanResponse approve(
            @PathVariable Long id,
            Authentication authentication) {
        return loanService.approveAndDisburse(id, authentication.getName());
    }

    @PostMapping("/{id}/reject")
    public LoanResponse reject(
            @PathVariable Long id,
            @RequestBody(required = false) RejectBody body,
            Authentication authentication) {
        String reason = body != null ? body.reason() : null;
        return loanService.reject(id, authentication.getName(), reason);
    }
}