package com.outreachai.controller;

import com.outreachai.dto.*;
import com.outreachai.service.draft.DraftService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/drafts")
public class DraftController {
    private final DraftService drafts;

    public DraftController(DraftService drafts) { this.drafts = drafts; }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DraftResponse create(@AuthenticationPrincipal UUID userId, @Valid @RequestBody DraftCreateRequest r) {
        return drafts.create(userId, r.founderId());
    }

    @GetMapping
    public List<DraftSummary> list(@AuthenticationPrincipal UUID userId) { return drafts.list(userId); }

    @GetMapping("/{id}")
    public DraftResponse get(@AuthenticationPrincipal UUID userId, @PathVariable UUID id) {
        return drafts.get(userId, id);
    }

    @PutMapping("/{id}")
    public DraftResponse update(@AuthenticationPrincipal UUID userId, @PathVariable UUID id,
                                @Valid @RequestBody DraftUpdateRequest r) {
        return drafts.update(userId, id, r);
    }

    @PostMapping("/{id}/test-send")
    public DraftResponse testSend(@AuthenticationPrincipal UUID userId, @PathVariable UUID id,
                                  @RequestBody TestSendRequest r) {
        return drafts.testSend(userId, id, r.reviewed());
    }
}
