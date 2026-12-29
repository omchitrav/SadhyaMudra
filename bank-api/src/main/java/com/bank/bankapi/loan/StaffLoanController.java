package com.bank.bankapi.loan;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/staff/loans")
public class StaffLoanController {

    private final LoanService loanService;

    public StaffLoanController(LoanService loanService) {
        this.loanService = loanService;
    }

    public record CreateLoanBody(
            @NotNull Long customerId,
            @NotNull Long accountId,
            @NotBlank @Pattern(regexp = "PERSONAL|HOME|AUTO|EDUCATION") String loanType,
            @NotNull @DecimalMin("1000.00") BigDecimal principalAmount,
            @NotNull @DecimalMin("0.01") @DecimalMax("50.00") BigDecimal annualInterestRate,
            @Min(1) @Max(360) int tenureMonths,
            @NotBlank @Size(max = 200) String purpose
    ) {}

    @GetMapping
    public List<LoanResponse> listAll() {
        return loanService.listAll();
    }

    @PostMapping
    public ResponseEntity<LoanResponse> createRequest(
            @Valid @RequestBody CreateLoanBody body,
            Authentication authentication) {
        LoanResponse created = loanService.createRequest(
                body.customerId(),
                body.accountId(),
                body.loanType(),
                body.principalAmount(),
                body.annualInterestRate(),
                body.tenureMonths(),
                body.purpose(),
                authentication.getName()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}