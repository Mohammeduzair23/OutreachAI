package com.outreachai.repository;

import com.outreachai.entity.OutreachEvent;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OutreachEventRepository extends JpaRepository<OutreachEvent, UUID> {}
