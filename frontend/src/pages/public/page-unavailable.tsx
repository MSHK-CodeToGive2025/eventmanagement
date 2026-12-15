import { Globe, Instagram, Facebook, MessageCircle, ExternalLink, Calendar } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const EXTERNAL_LINKS = [
  {
    label: 'Instagram',
    displayText: 'http://www.instagram.com/zubinfoundation',
    href: 'http://www.instagram.com/zubinfoundation',
    icon: Instagram,
  },
  {
    label: 'Facebook',
    displayText: 'http://www.facebook.com/zubinfoundation',
    href: 'http://www.facebook.com/zubinfoundation',
    icon: Facebook,
  },
  {
    label: 'Website',
    displayText: 'https://www.zubinfoundation.org/',
    href: 'https://www.zubinfoundation.org/',
    icon: Globe,
  },
  {
    label: 'WhatsApp',
    displayText: '+852 96826723',
    href: 'https://wa.me/85296826723',
    icon: MessageCircle,
  },
] as const;

/**
 * Notice page displayed at `/` informing visitors that the page is no longer available
 * and directing them to The Zubin Foundation's official channels.
 */
export default function PageUnavailable() {
  return (
    <main className="flex-1 flex items-center justify-center bg-gradient-to-br from-yellow-50 via-white to-yellow-50/70 px-4 py-12">
      <Card className="w-full max-w-xl border-yellow-200/80 shadow-lg rounded-2xl bg-white">
        <CardContent className="p-8 md:p-10 space-y-6">
          <div className="flex items-center justify-center">
            <img
              src="/Zubin_Plus_Line.png"
              alt="The Zubin Foundation Logo"
              className="h-20 w-auto"
            />
            <Calendar className="h-8 w-8 text-yellow-500 ml-1" aria-hidden="true" />
            <span className="text-xl font-bold text-yellow-500">Zubin</span>
            <span className="text-xl font-bold ml-1">Events</span>
          </div>

          <div className="text-center space-y-3">
            <h1 className="text-2xl md:text-2xl font-bold text-gray-900">
              To learn more about The Zubin Foundation and its events, please visit:
            </h1>
          </div>

          <ul className="space-y-3 pt-2">
            {EXTERNAL_LINKS.map(({ label, displayText, href, icon: Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/60 px-4 py-3 text-sm md:text-base transition-colors hover:border-yellow-400 hover:bg-yellow-50/70 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-yellow-100 text-yellow-700 group-hover:bg-yellow-200">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <span className="font-semibold text-gray-800 mr-1.5">{label}:</span>
                      <span className="text-yellow-700 underline decoration-yellow-400/70 underline-offset-2 break-all group-hover:text-yellow-800">
                        {displayText}
                      </span>
                    </div>
                  </div>
                  <ExternalLink
                    className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-yellow-700"
                    aria-hidden="true"
                  />
                </a>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
