import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE = 'https://www.mtechrepairs.co.uk';

function upsertMeta(selector, attrName, attrValue, content) {
  let tag = document.querySelector(selector);
  let created = false;
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
    created = true;
  }
  const prev = tag.getAttribute('content');
  if (content) tag.setAttribute('content', content);
  return { tag, created, prev };
}

// Sets <title>, meta description, meta keywords, Open Graph tags, and canonical URL per page.
export default function useDocumentMeta(title, description, keywords) {
  const { pathname } = useLocation();

  useEffect(() => {
    const prevTitle = document.title;
    if (title) document.title = title;

    const descState = upsertMeta('meta[name="description"]', 'name', 'description', description);
    const keyState = upsertMeta('meta[name="keywords"]', 'name', 'keywords', keywords);
    const ogTitleState = upsertMeta('meta[property="og:title"]', 'property', 'og:title', title);
    const ogDescState = upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);

    const path = pathname === '/' ? '/' : pathname.replace(/\/$/, '');
    let linkTag = document.querySelector('link[rel="canonical"]');
    let linkCreated = false;
    if (!linkTag) {
      linkTag = document.createElement('link');
      linkTag.setAttribute('rel', 'canonical');
      document.head.appendChild(linkTag);
      linkCreated = true;
    }
    const prevCanonical = linkTag.getAttribute('href');
    linkTag.setAttribute('href', SITE + path);

    return () => {
      document.title = prevTitle;

      [descState, keyState, ogTitleState, ogDescState].forEach(({ tag, created, prev }) => {
        if (created) tag.remove();
        else if (prev !== null) tag.setAttribute('content', prev);
      });

      if (linkCreated) {
        linkTag.remove();
      } else if (prevCanonical !== null) {
        linkTag.setAttribute('href', prevCanonical);
      }
    };
  }, [title, description, keywords, pathname]);
}
