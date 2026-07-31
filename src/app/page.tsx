"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { PublicNav } from "@/components/PublicNav";

// Updated paths matching your public/ images directory
const HERO_IMAGES = [
  "/images/hero-students1.jpeg",
  "/images/hero-students2.jpeg",
  "/images/hero-students3.jpeg",
  "/images/hero-students4.jpeg",
];

const FEATURES = [
  {
    icon: "01",
    title: "Class Content",
    body: "Notes, videos, and resources organized by class and subject, uploaded directly by your teachers.",
  },
  {
    icon: "02",
    title: "Assignments",
    body: "Submit work online and track feedback and scores as soon as your teacher grades it.",
  },
  {
    icon: "03",
    title: "CBT Quizzes",
    body: "Timed, computer-based tests with instant results — the same format used in national exams.",
  },
  {
    icon: "04",
    title: "Results",
    body: "Termly report cards with subject breakdowns, class position, and teacher remarks.",
  },
];

export default function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);

  // Auto-advance slides every 4 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 4000);

    return () => clearInterval(timer);
  }, []);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % HERO_IMAGES.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + HERO_IMAGES.length) % HERO_IMAGES.length);
  };

  return (
    <div className="landing-page">
      <PublicNav />

      <section className="hero">
        {/* Background Image Carousel */}
        <div className="hero-carousel">
          {HERO_IMAGES.map((src, index) => (
            <div
              key={src}
              className={`carousel-slide ${index === currentSlide ? "active" : ""}`}
            >
              <Image
                src={src}
                alt={`GSS Lafia students slide ${index + 1}`}
                fill
                priority={index === 0}
                style={{ objectFit: "cover" }}
              />
            </div>
          ))}
          {/* Dark Overlay to make text legible over photos */}
          <div className="hero-overlay" />
        </div>

        {/* Hero Content Overlay */}
        <div className="hero-content">
          <span className="hero-eyebrow">Government Science School Lafia · Nasarawa State</span>
          <h1>
            Learning,<br />organized.
          </h1>
          <p className="hero-sub">
            One platform for GSS Lafia's classes, assignments, quizzes, and results —
            built for students, teachers, and school administration.
          </p>
          <Link href="/login" className="hero-cta">Login to your account →</Link>
        </div>

        {/* Carousel Navigation Controls */}
        <div className="carousel-controls">
          <button onClick={prevSlide} aria-label="Previous slide" className="carousel-btn">
            ‹
          </button>
          
          <div className="carousel-dots">
            {HERO_IMAGES.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`dot ${index === currentSlide ? "active" : ""}`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          <button onClick={nextSlide} aria-label="Next slide" className="carousel-btn">
            ›
          </button>
        </div>
      </section>

      <section className="feature-grid">
        {FEATURES.map((f) => (
          <div key={f.title} className="feature-card">
            <span className="feature-index">{f.icon}</span>
            <h3>{f.title}</h3>
            <p>{f.body}</p>
          </div>
        ))}
      </section>

      <footer className="landing-footer">
        <p>Government Science School Lafia, Nasarawa State, Nigeria</p>
      </footer>
    </div>
  );
}