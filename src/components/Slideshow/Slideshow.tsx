import { useCallback, useEffect, useState } from 'react';
import { DeletePhoto } from '~/components/DeletePhoto/DeletePhoto';
import type { Slide } from '~/server-functions';
import { SlideOverlay } from './SlideOverlay';
import styles from './Slideshow.module.css';

interface SlideshowProps {
  slides: Slide[];
  intervalInMs?: number;
  random?: boolean;
  displayOverlay?: boolean;
}

export function Slideshow({
  slides,
  intervalInMs = 20000,
  random = false,
  displayOverlay = true,
}: SlideshowProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [localSlides, setLocalSlides] = useState<Slide[]>([]);
  const slideCount = localSlides.length;
  const currentIndex = slideIndex % (slideCount || 1);

  const nextSlide = useCallback(() => {
    if (slideCount < 2) return;

    const offset = random ? 1 + getRandomNumber(slideCount - 1) : 1;
    setSlideIndex((currentIndex + offset) % slideCount);
  }, [currentIndex, random, slideCount]);

  const prevSlide = useCallback(() => {
    setSlideIndex((index) => (index - 1 + slideCount) % slideCount);
  }, [slideCount]);

  const deleteSlide = (): void => {
    const newSlides = localSlides.filter((s) => s.url !== currentSlide.url);
    setLocalSlides(newSlides);
  };

  useEffect(() => {
    if (slideCount < 2) return;

    const interval = setInterval(nextSlide, intervalInMs);
    return () => clearInterval(interval);
  }, [nextSlide, intervalInMs, slideCount]);

  useEffect(() => {
    if (random && slideCount > 0) {
      setSlideIndex(getRandomNumber(slideCount));
    }
  }, [random, slideCount]);

  useEffect(() => {
    setLocalSlides(slides);
  }, [slides]);

  if (slideCount === 0) {
    return null;
  }

  const currentSlide = localSlides[currentIndex];

  return (
    <div className={styles.slideshowContainer}>
      {!random && (
        <>
          <button
            type="button"
            className={`${styles.navButton} ${styles.prevButton}`}
            onClick={prevSlide}
            aria-label="Previous slide"
          >
            ‹
          </button>

          <button
            type="button"
            className={`${styles.navButton} ${styles.nextButton}`}
            onClick={nextSlide}
            aria-label="Next slide"
          >
            ›
          </button>
        </>
      )}
      {currentSlide && (
        <div key={currentIndex} className={styles.slide}>
          <DeletePhoto slide={currentSlide.url} deleteSlide={deleteSlide} />
          <div
            className={styles.background}
            style={{ backgroundImage: `url(${currentSlide.url})` }}
          />
          <div className={styles.imageContainer}>
            <img
              src={currentSlide.url}
              alt={`Slide ${currentIndex}`}
              className={styles.mainImage}
            />
          </div>
          {displayOverlay && <SlideOverlay slide={currentSlide} />}
        </div>
      )}
    </div>
  );
}

function getRandomNumber(maxExclusive: number): number {
  const uint32Range = 2 ** 32;
  if (
    !Number.isInteger(maxExclusive) ||
    maxExclusive < 1 ||
    maxExclusive > uint32Range
  ) {
    throw new RangeError('maxExclusive must be an integer from 1 through 2^32');
  }

  // Discard the incomplete final group so each possible remainder is equally likely.
  const limit = uint32Range - (uint32Range % maxExclusive);
  const values = new Uint32Array(1);
  do {
    crypto.getRandomValues(values);
  } while (values[0] >= limit);

  return values[0] % maxExclusive;
}
