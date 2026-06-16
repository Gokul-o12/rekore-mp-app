export interface EventItem {
  title: string;
  link: string;
  pubDate: string;
  formattedDate: string;
  description: string;
  imageUrl: string;
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  } catch {
    return dateStr;
  }
}

const FALLBACK_EVENTS: EventItem[] = [
  {
    title: 'TWMF 2025 Inaugural Event',
    link: 'https://docs.twmf.org/events/2025-twmf-inaugural',
    pubDate: 'Mon, 10 Feb 2025 00:00:00 GMT',
    formattedDate: 'Feb 10, 2025',
    description:
      'Official highlights of the Tamilnadu Waste Management Forum (TWMF) 2025 inaugural event, bringing together circular economy pioneers.',
    imageUrl:
      'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800',
  },
  {
    title:
      'TWMF – Holistic Waste Management Awareness Program for Tirupur District School Teachers',
    link: 'https://docs.twmf.org/events/twmf-tirupur-teachers-awareness-2025',
    pubDate: 'Wed, 12 Feb 2025 00:00:00 GMT',
    formattedDate: 'Feb 12, 2025',
    description:
      'TWMF conducted an awareness program on Holistic Waste Management for Tirupur District Government school teachers on 02 December 2025.',
    imageUrl:
      'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&q=80&w=800',
  },
];

export const eventsApi = {
  fetchEvents: async (): Promise<EventItem[]> => {
    try {
      const response = await fetch('https://docs.twmf.org/events/rss.xml');
      if (!response.ok) {
        throw new Error(`Failed to fetch events: ${response.statusText}`);
      }
      const xmlText = await response.text();

      const itemRegex = /<item>([\s\S]*?)<\/item>/g;
      let match;
      const events: EventItem[] = [];

      while ((match = itemRegex.exec(xmlText)) !== null) {
        const itemText = match[1];

        // Title
        const titleMatch = itemText.match(
          /<title>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/title>/
        );
        const title = (titleMatch ? titleMatch[1] || titleMatch[2] : '').trim();

        // Link
        const linkMatch = itemText.match(/<link>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/link>/);
        let link = (linkMatch ? linkMatch[1] || linkMatch[2] : '').trim();
        if (link.startsWith('https://your-site.com')) {
          link = link.replace('https://your-site.com', 'https://docs.twmf.org');
        }

        // Description
        const descMatch = itemText.match(
          /<description>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/description>/
        );
        const description = (descMatch ? descMatch[1] || descMatch[2] : '').trim();

        // PubDate
        const dateMatch = itemText.match(
          /<pubDate>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/pubDate>/
        );
        const pubDate = (dateMatch ? dateMatch[1] || dateMatch[2] : '').trim();

        // Image URL from content or description
        const contentMatch = itemText.match(/<content:encoded>([\s\S]*?)<\/content:encoded>/);
        const content = contentMatch ? contentMatch[1] : '';

        const imgMatch = (content + description).match(/<img[^>]+src=["']([^"']+)["']/i);
        let imageUrl = '';
        if (imgMatch) {
          imageUrl = imgMatch[1];
          if (imageUrl.startsWith('https://your-site.com')) {
            imageUrl = imageUrl.replace('https://your-site.com', 'https://docs.twmf.org');
          } else if (imageUrl.startsWith('/')) {
            imageUrl = `https://docs.twmf.org${imageUrl}`;
          }
        }

        events.push({
          title,
          link,
          pubDate,
          formattedDate: formatDate(pubDate),
          description,
          imageUrl,
        });
      }

      if (events.length === 0) {
        return FALLBACK_EVENTS;
      }
      return events;
    } catch (error) {
      console.error('Error fetching/parsing TWMF events:', error);
      return FALLBACK_EVENTS;
    }
  },
};
