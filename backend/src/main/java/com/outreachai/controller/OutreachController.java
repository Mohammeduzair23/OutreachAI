package com.outreachai.controller;

import com.outreachai.dto.OutreachEventRequest;
import com.outreachai.dto.OutreachRow;
import com.outreachai.service.OutreachService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/outreach")
public class OutreachController {
    private final OutreachService outreach;

    public OutreachController(OutreachService outreach) { this.outreach = outreach; }

    @GetMapping
    public List<OutreachRow> list(@AuthenticationPrincipal UUID userId) { return outreach.list(userId); }

    @PostMapping("/events")
    @ResponseStatus(HttpStatus.CREATED)
    public void record(@AuthenticationPrincipal UUID userId, @Valid @RequestBody OutreachEventRequest r) {
        outreach.record(userId, r);
    }
}
