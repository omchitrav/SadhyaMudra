package com.bank.bankapi.account;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AccountRepository extends JpaRepository<Account, Long> {
    List<Account> findByCustomer_Id(Long customerId);
    List<Account> findByCustomer_Username(String username);
}