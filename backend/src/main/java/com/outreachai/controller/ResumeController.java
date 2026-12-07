package com.outreachai.controller;

import com.outreachai.dto.ResumeResponse;
import com.outreachai.service.resume.ResumeService;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/resumes")
public class ResumeController {
    private final ResumeService resumes;

    public ResumeController(ResumeService resumes) { this.resumes = resumes; }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ResumeResponse upload(@AuthenticationPrincipal UUID userId, @RequestParam("file") MultipartFile file) {
        return resumes.upload(userId, file);
    }
}
