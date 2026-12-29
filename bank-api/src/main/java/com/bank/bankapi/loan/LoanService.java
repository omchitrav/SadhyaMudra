package com.bank.bankapi.loan;

import com.bank.bankapi.account.Account;
import com.bank.bankapi.account.AccountRepository;
import com.bank.bankapi.customer.Customer;
import com.bank.bankapi.customer.CustomerRepository;
import com.bank.bankapi.transaction.MoneyMovementService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class LoanService {

    private final LoanRepository loans;
    private final CustomerRepository customers;
    private final AccountRepository accounts;
    private final MoneyMovementService moneyMovement;

    public LoanService(
            LoanRepository loans,
            CustomerRepository customers,
            AccountRepository accounts,
            MoneyMovementService moneyMovement) {
        this.loans = loans;
        this.customers = customers;
        this.accounts = accounts;
        this.moneyMovement = moneyMovement;
    }

    public static BigDecimal calculateMonthlyEmi(
            BigDecimal principal, BigDecimal annualRatePercent, int tenureMonths) {
        double p = principal.doubleValue();
        double r = annualRatePercent.doubleValue() / 12.0 / 100.0;
        if (r == 0) {
            return principal.divide(BigDecimal.valueOf(tenureMonths), 2, RoundingMode.HALF_UP);
        }
        double factor = Math.pow(1 + r, tenureMonths);
        double emi = (p * r * factor) / (factor - 1);
        return BigDecimal.valueOf(emi).setScale(2, RoundingMode.HALF_UP);
    }

    public LoanResponse toResponse(Loan loan) {
        String customerName = customers.findById(loan.getCustomerId())
                .map(Customer::getFullName)
                .orElse(null);
        String accountNumber = accounts.findById(loan.getAccountId())
                .map(Account::getAccountNumber)
                .orElse(null);

        return new LoanResponse(
                loan.getId(),
                loan.getCustomerId(),
                customerName,
                loan.getAccountId(),
                accountNumber,
                loan.getCurrency(),
                loan.getLoanType(),
                loan.getPrincipalAmount(),
                loan.getAnnualInterestRate(),
                loan.getTenureMonths(),
                loan.getMonthlyEmi(),
                loan.getRemainingBalance(),
                loan.getPurpose(),
                loan.getStatus(),
                loan.getRejectionReason(),
                loan.getRequestedBy(),
                loan.getReviewedBy(),
                loan.getCreatedAt(),
                loan.getDisbursedAt()
        );
    }

    @Transactional
    public LoanResponse createRequest(
            Long customerId,
            Long accountId,
            String loanType,
            BigDecimal principalAmount,
            BigDecimal annualInterestRate,
            int tenureMonths,
            String purpose,
            String requestedBy) {
        customers.findById(customerId)
                .orElseThrow(() -> new IllegalArgumentException("Customer not found"));
        Account account = accounts.findById(accountId)
                .orElseThrow(() -> new IllegalArgumentException("Disbursement account not found"));

        if (!account.getCustomerId().equals(customerId)) {
            throw new IllegalArgumentException("Account does not belong to this customer");
        }

        BigDecimal emi = calculateMonthlyEmi(principalAmount, annualInterestRate, tenureMonths);

        Loan saved = loans.save(new Loan(
                customerId,
                accountId,
                account.getCurrency(),
                loanType,
                principalAmount.setScale(2, RoundingMode.HALF_UP),
                annualInterestRate.setScale(2, RoundingMode.HALF_UP),
                tenureMonths,
                emi,
                purpose.trim(),
                requestedBy
        ));
        return toResponse(saved);
    }

    @Transactional
    public LoanResponse approveAndDisburse(Long loanId, String reviewer) {
        Loan loan = loans.findById(loanId)
                .orElseThrow(() -> new IllegalArgumentException("Loan not found"));
        loan.approve(reviewer);
        // Credits the customer's linked account and logs a transaction entry.
        moneyMovement.moveMoney(loan.getAccountId(), loan.getPrincipalAmount(), "DEPOSIT");
        return toResponse(loan);
    }

    @Transactional
    public LoanResponse reject(Long loanId, String reviewer, String reason) {
        Loan loan = loans.findById(loanId)
                .orElseThrow(() -> new IllegalArgumentException("Loan not found"));
        loan.reject(reviewer, reason);
        return toResponse(loan);
    }

    public List<LoanResponse> listAll() {
        return loans.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    public List<LoanResponse> listAllocatedForCustomer(String username) {
        Customer customer = customers.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Customer not found"));
        return loans.findByCustomerIdAndStatusInOrderByDisbursedAtDesc(
                        customer.getId(),
                        List.of("ACTIVE", "CLOSED"))
                .stream()
                .map(this::toResponse)
                .toList();
    }
}