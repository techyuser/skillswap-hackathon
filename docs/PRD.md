# Product Requirements Document (PRD): SkillSwap

## 1. Product Overview
**SkillSwap** is a peer-to-peer micro-learning marketplace where community members exchange knowledge directly using a standardized credit economy. Instead of monetary transactions, users teach what they know (earning credits) and learn what they love (spending credits). 

- **Tagline:** Teach what you know. Learn what you love.
- **Roll Number:** HACK-2026-SKILLSWAP-09

## 2. Problem Statement
Traditional online learning platforms are expensive, rigid, and transactional. Informal peer mentoring lacks reliable scheduling, accountability, escrow protection, and fair value exchange. Communities lack a decentralized mechanism to leverage internal expertise.

## 3. Vision and Mission
- **Vision:** Create a vibrant, self-sustaining micro-learning ecosystem where every member is both a teacher and a learner.
- **Mission:** Empower individuals to share niche skills through friction-free, credit-backed live learning sessions.

## 4. Objectives and Measurable Success Criteria
- 100% credit ledger reconciliation (balance always equals initial capital + sum of transactions).
- Zero self-booking and zero double-booking violations.
- Sub-second UI state updates across member switching.
- 12+ pre-populated high-value mentor offers spanning technology, design, music, languages, and wellness.

## 5. Target Users and User Personas
1. **The Ambitious Learner (e.g., Alex Chen):** Wants to upskill in AI prompt engineering, UI motion design, or financial modeling without costly subscriptions.
2. **The Expert Mentor (e.g., Dr. Maya Patel):** Wants to share domain expertise, build community reputation, and earn credits for personal learning pursuits.

## 6. Core Product Features
1. **Skill Marketplace:** Browse, search, filter (category, level, price, rating), and inspect mentor offers.
2. **Credit Wallet & Ledger:** Live balance tracking, transparent transaction history (booking, refund, earning), and strict reconciliation.
3. **Session Booking & Lifecycle:** 7-day slot availability, strict business rule validation (credits, overlapping sessions, max 3 active bookings, self-booking prevention), confirmation modals.
4. **My Sessions (Learner Desk):** Track active, completed, and cancelled sessions. Automated refund calculations (full refund ≥ 2h, 50% refund rounded down < 2h). Rating & review submission (1–5 stars).
5. **Mentor Desk:** Offer creation workflow with time slot management, incoming booking management, session completion trigger (credits transferred to mentor upon completion).
6. **Demo Member Switcher:** Instant switching between 4 pre-configured demo members with isolated/shared states and Reset Data capability.

## 7. MVP Prioritization (MoSCoW)
- **Must Have:** Marketplace, Wallet ledger, Booking engine with validation, My Sessions with refund logic, Mentor Desk with completion crediting, Demo Member system, Premium dark UI.
- **Should Have:** Advanced filters, star ratings, automated cancellation slot reopening, toast notifications.
- **Could Have:** Direct chat preview, bookmarking, calendar export.
- **Won't Have (v1):** Real video streaming integration (simulated interactive whiteboard/meeting link), payment gateway integration.
