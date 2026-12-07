package com.outreachai.repository;

import com.outreachai.entity.Resume;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResumeRepository extends JpaRepository<Resume, UUID> {
    void deleteByUserId(UUID userId);
}
