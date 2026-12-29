package com.bank.bankapi.loan;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "loan_categories")
public class LoanCategory {

    @Id
    @Column(length = 20)
    private String loanType; // PERSONAL | HOME | AUTO | EDUCATION

    @Column(nullable = false, length = 60)
    private String displayName;

    @Column(nullable = false, length = 220)
    private String description;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal annualInterestRate;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal minAmount;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal maxAmount;

    @Column(nullable = false)
    private int minTenureMonths;

    @Column(nullable = false)
    private int maxTenureMonths;

    @Column(nullable = false, length = 3)
    private String currency = "INR";

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    protected LoanCategory() {}

    public LoanCategory(
            String loanType,
            String displayName,
            String description,
            BigDecimal annualInterestRate,
            BigDecimal minAmount,
            BigDecimal maxAmount,
            int minTenureMonths,
            int maxTenureMonths,
            String currency) {
        this.loanType = loanType;
        this.displayName = displayName;
        this.description = description;
        this.annualInterestRate = annualInterestRate;
        this.minAmount = minAmount;
        this.maxAmount = maxAmount;
        this.minTenureMonths = minTenureMonths;
        this.maxTenureMonths = maxTenureMonths;
        this.currency = currency;
        this.updatedAt = Instant.now();
    }

    public void update(
            String displayName,
            String description,
            BigDecimal annualInterestRate,
            BigDecimal minAmount,
            BigDecimal maxAmount,
            int minTenureMonths,
            int maxTenureMonths) {
        if (minAmount.compareTo(maxAmount) > 0) {
            throw new IllegalArgumentException("Minimum amount cannot exceed maximum amount");
        }
        if (minTenureMonths > maxTenureMonths) {
            throw new IllegalArgumentException("Minimum tenure cannot exceed maximum tenure");
        }
        this.displayName = displayName;
        this.description = description;
        this.annualInterestRate = annualInterestRate;
        this.minAmount = minAmount;
        this.maxAmount = maxAmount;
        this.minTenureMonths = minTenureMonths;
        this.maxTenureMonths = maxTenureMonths;
        this.updatedAt = Instant.now();
    }

    public String getLoanType() { return loanType; }
    public String getDisplayName() { return displayName; }
    public String getDescription() { return description; }
    public BigDecimal getAnnualInterestRate() { return annualInterestRate; }
    public BigDecimal getMinAmount() { return minAmount; }
    public BigDecimal getMaxAmount() { return maxAmount; }
    public int getMinTenureMonths() { return minTenureMonths; }
    public int getMaxTenureMonths() { return maxTenureMonths; }
    public String getCurrency() { return currency; }
    public Instant getUpdatedAt() { return updatedAt; }
}