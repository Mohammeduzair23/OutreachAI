package com.outreachai.dto;

/** Each component is 0-100 before weighting. */
public record ComponentScores(int skills, int industry, int education, int experience, int location) {}
