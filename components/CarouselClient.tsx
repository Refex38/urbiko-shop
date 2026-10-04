"use client";

import { useRef, useState } from "react";

export default function CarouselClient({ children }: { children: React.ReactNode }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDown, setIsDown] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const onMouseDown = (e: React.MouseEvent) => {
    setIsDown(true);
    setIsDragging(false); // Reset drag state
    if (scrollRef.current) {
      setStartX(e.pageX - scrollRef.current.offsetLeft);
      setScrollLeft(scrollRef.current.scrollLeft);
    }
  };

  const onMouseLeave = () => {
    setIsDown(false);
    setIsDragging(false);
  };

  const onMouseUp = () => {
    setIsDown(false);
    // isDragging remains true briefly so clickCapture can block the click
    setTimeout(() => setIsDragging(false), 50);
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDown || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX); // Remove the * 2 multiplier to match exact mouse movement
    if (Math.abs(walk) > 10) {
      setIsDragging(true); // Flag that we actually dragged, not just clicked
    }
    scrollRef.current.scrollLeft = scrollLeft - walk;
  };

  const onClickCapture = (e: React.MouseEvent) => {
    // Prevent link clicks if the user was just dragging the carousel
    if (isDragging) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <div
      ref={scrollRef}
      onMouseDown={onMouseDown}
      onMouseLeave={onMouseLeave}
      onMouseUp={onMouseUp}
      onMouseMove={onMouseMove}
      onClickCapture={onClickCapture}
      onDragStart={(e) => e.preventDefault()} // Prevent browser ghost image dragging
      className={`flex overflow-x-auto gap-6 pb-8 hide-scrollbar select-none ${isDown ? 'cursor-grabbing' : 'cursor-grab snap-x snap-mandatory'}`}
      style={{ scrollBehavior: isDown ? 'auto' : 'smooth' }}
    >
      {children}
    </div>
  );
}
