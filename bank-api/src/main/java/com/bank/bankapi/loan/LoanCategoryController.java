package com.bank.bankapi.loan;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
public class LoanCategoryController {

    private final LoanCategoryRepository categories;

    public LoanCategoryController(LoanCategoryRepository categories) {
        this.categories = categories;
    }

    public record UpdateCategoryBody(
            @NotBlank @Size(max = 60) String displayName,
            @NotBlank @Size(max = 220) String description,
            @NotNull @DecimalMin("0.01") @DecimalMax("50.00") BigDecimal annualInterestRate,
            @NotNull @DecimalMin("1000.00") BigDecimal minAmount,
            @NotNull @DecimalMin("1000.00") BigDecimal maxAmount,
            @Min(1) @Max(360) int minTenureMonths,
            @Min(1) @Max(360) int maxTenureMonths
    ) {}

    @Bean
    CommandLineRunner seedLoanCategories() {
        return args -> {
            if (categories.count() == 0) {
                categories.saveAll(List.of(
                    new LoanCategory(
                        "PERSONAL",
                        "Personal Loan",
                        "Flexible unsecured financing for medical, travel, or household needs.",
                        new BigDecimal("12.50"),
                        new BigDecimal("10000"),
                        new BigDecimal("1500000"),
                        6, 60, "INR"
                    ),
                    new LoanCategory(
                        "HOME",
                        "Home Loan",
                        "Long-tenure financing for purchasing, building, or renovating a home.",
                        new BigDecimal("8.75"),
                        new BigDecimal("200000"),
                        new BigDecimal("10000000"),
                        24, 240, "INR"
                    ),
                    new LoanCategory(
                        "AUTO",
                        "Auto Loan",
                        "Quick financing for new or pre-owned two-wheelers and cars.",
                        new BigDecimal("9.50"),
                        new BigDecimal("50000"),
                        new BigDecimal("3000000"),
                        12, 84, "INR"
                    ),
                    new LoanCategory(
                        "EDUCATION",
                        "Education Loan",
                        "Low-interest support for higher education, tuition, and living expenses.",
                        new BigDecimal("8.00"),
                        new BigDecimal("50000"),
                        new BigDecimal("5000000"),
                        12, 120, "INR"
                    )
                ));
            }
        };
    }

    @GetMapping("/api/loans/categories")
    public List<LoanCategory> listCategories() {
        return categories.findAll();
    }

    @PutMapping("/api/admin/loans/categories/{loanType}")
    @Transactional
    public LoanCategory updateCategory(
            @PathVariable String loanType,
            @Valid @RequestBody UpdateCategoryBody body) {
        LoanCategory category = categories.findById(loanType.toUpperCase())
                .orElseThrow(() -> new IllegalArgumentException("Loan category not found"));

        category.update(
                body.displayName().trim(),
                body.description().trim(),
                body.annualInterestRate(),
                body.minAmount(),
                body.maxAmount(),
                body.minTenureMonths(),
                body.maxTenureMonths()
        );
        return category;
    }
}