package com.bank.bankapi.staff;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/admin/staff")
public class AdminStaffController {

    private final StaffUserRepository staffUsers;
    private final PasswordEncoder passwordEncoder;

    public AdminStaffController(
            StaffUserRepository staffUsers,
            PasswordEncoder passwordEncoder) {
        this.staffUsers = staffUsers;
        this.passwordEncoder = passwordEncoder;
    }

    public record StaffUserResponse(
            Long id,
            String username,
            String fullName,
            String role,
            boolean enabled,
            Instant createdAt
    ) {
        static StaffUserResponse from(StaffUser user) {
            return new StaffUserResponse(
                    user.getId(),
                    user.getUsername(),
                    user.getFullName(),
                    user.getRole(),
                    user.isEnabled(),
                    user.getCreatedAt()
            );
        }
    }

    public record CreateStaffRequest(
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Size(max = 60) String username,
            @NotBlank @Size(min = 8, max = 128) String password,
            @NotBlank @Pattern(regexp = "STAFF|ADMIN") String role
    ) {}

    public record UpdateStatusRequest(boolean enabled) {}

    public record UpdateRoleRequest(
            @NotBlank @Pattern(regexp = "STAFF|ADMIN") String role
    ) {}

    @GetMapping
    public List<StaffUserResponse> listStaff() {
        return staffUsers.findAll().stream()
                .map(StaffUserResponse::from)
                .toList();
    }

    @PostMapping
    @Transactional
    public ResponseEntity<StaffUserResponse> createStaff(
            @Valid @RequestBody CreateStaffRequest request) {
        String normalizedUsername = request.username().trim().toLowerCase();
        if (staffUsers.existsByUsernameIgnoreCase(normalizedUsername)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A staff ID with this username already exists"
            );
        }

        StaffUser saved = staffUsers.save(new StaffUser(
                normalizedUsername,
                request.fullName().trim(),
                passwordEncoder.encode(request.password()),
                request.role()
        ));

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(StaffUserResponse.from(saved));
    }

    @PatchMapping("/{id}/status")
    @Transactional
    public StaffUserResponse updateStatus(
            @PathVariable Long id,
            @RequestBody UpdateStatusRequest request) {
        StaffUser user = staffUsers.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Staff user not found"));
        user.setEnabled(request.enabled());
        return StaffUserResponse.from(user);
    }

    @PatchMapping("/{id}/role")
    @Transactional
    public StaffUserResponse updateRole(
            @PathVariable Long id,
            @Valid @RequestBody UpdateRoleRequest request) {
        StaffUser user = staffUsers.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Staff user not found"));
        user.setRole(request.role());
        return StaffUserResponse.from(user);
    }
}