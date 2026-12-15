import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import PageUnavailable from '../page-unavailable';
import App from '@/App';

beforeEach(() => {
  window.scrollTo = vi.fn();
});

vi.mock('@/services/eventService', () => ({
  default: {
    getPublicNonExpiredEvents: vi.fn().mockResolvedValue([]),
    getEventImageUrl: vi.fn().mockReturnValue(''),
  },
}));

vi.mock('@/services/authService', () => ({
  default: {
    getInstance: () => ({
      isAuthenticated: () => false,
      getCurrentUser: vi.fn().mockResolvedValue(null),
      logout: vi.fn(),
    }),
  },
  getUserName: vi.fn().mockReturnValue('User'),
}));

describe('PageUnavailable and root/home routing', () => {
  it('renders the unavailable message and all Zubin Foundation links', () => {
    render(<PageUnavailable />);

    expect(screen.getByAltText('The Zubin Foundation Logo')).toBeInTheDocument();
    expect(screen.getByText('Zubin')).toBeInTheDocument();
    expect(screen.getByText('Events')).toBeInTheDocument();
    expect(screen.getByText('This page is no longer available.')).toBeInTheDocument();
    expect(
      screen.getByText('To learn more about The Zubin Foundation and Its events, please visit:'),
    ).toBeInTheDocument();

    const instagramLink = screen.getByRole('link', { name: /Instagram:/i });
    expect(instagramLink).toHaveAttribute('href', 'http://www.instagram.com/zubinfoundation');

    const facebookLink = screen.getByRole('link', { name: /Facebook:/i });
    expect(facebookLink).toHaveAttribute('href', 'http://www.facebook.com/zubinfoundation');

    const websiteLink = screen.getByRole('link', { name: /Website:/i });
    expect(websiteLink).toHaveAttribute('href', 'https://www.zubinfoundation.org/');

    const whatsappLink = screen.getByRole('link', { name: /WhatsApp:/i });
    expect(whatsappLink).toHaveAttribute('href', 'https://wa.me/85296826723');
    expect(whatsappLink).toHaveTextContent('+852 96826723');
  });

  it('renders PageUnavailable at "/" without Navigation', () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    expect(screen.getByAltText('The Zubin Foundation Logo')).toBeInTheDocument();
    expect(screen.getByText('Zubin')).toBeInTheDocument();
    expect(screen.getByText('Events')).toBeInTheDocument();
    expect(screen.getByText('This page is no longer available.')).toBeInTheDocument();
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
  });

  it('renders LandingPage at "/home" with Navigation pointing to "/home"', async () => {
    window.history.pushState({}, '', '/home');
    render(<App />);

    expect(
      await screen.findByText("Transforming Lives of Hong Kong's Ethnically Diverse Individuals"),
    ).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();

    const logoLink = screen.getByRole('link', { name: /The Zubin Foundation Logo/i });
    expect(logoLink).toHaveAttribute('href', '/home');
  });
});
