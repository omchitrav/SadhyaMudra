package com.bank.bankapi.transaction;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AccountTransactionRepository
        extends JpaRepository<AccountTransaction, Long> {

    List<AccountTransaction> findByAccount_IdOrderByCreatedAtDesc(Long accountId);
}