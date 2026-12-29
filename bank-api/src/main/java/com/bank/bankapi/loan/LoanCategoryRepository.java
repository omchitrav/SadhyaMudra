package com.bank.bankapi.loan;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LoanCategoryRepository extends JpaRepository<LoanCategory, String> {
}