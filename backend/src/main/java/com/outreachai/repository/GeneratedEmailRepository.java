package com.outreachai.repository;

import com.outreachai.entity.GeneratedEmail;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GeneratedEmailRepository extends JpaRepository<GeneratedEmail, UUID> {
    /** Ownership is part of the lookup, so another user's draft is simply "not found". */
    Optional<GeneratedEmail> findByIdAndUserId(UUID id, UUID userId);
}
