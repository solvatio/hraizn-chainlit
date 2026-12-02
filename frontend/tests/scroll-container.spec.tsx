import { render } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import ScrollContainer from '@/components/chat/ScrollContainer';

const chatMessages = vi.hoisted(() => ({
  messages: [{ id: 'restored-message' }]
}));
let animationFrameCallbacks: FrameRequestCallback[];
const scrollIntoView = vi.fn();

vi.mock('@chainlit/react-client', () => ({
  useChatMessages: () => chatMessages
}));

beforeEach(() => {
  chatMessages.messages = [{ id: 'restored-message' }];
  animationFrameCallbacks = [];
  scrollIntoView.mockClear();
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((callback: FrameRequestCallback) => {
      animationFrameCallbacks.push(callback);
      return animationFrameCallbacks.length;
    })
  );
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
    configurable: true,
    get: () => 1200
  });
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
    configurable: true,
    value: function (options: ScrollToOptions) {
      this.scrollTop = options.top ?? 0;
    }
  });
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    configurable: true,
    value: scrollIntoView
  });
});

it('scrolls a restored thread to the bottom only once', () => {
  const autoScrollRef = { current: false };

  const { container, rerender } = render(
    <ScrollContainer
      autoScrollRef={autoScrollRef}
      autoScrollUserMessage
      scrollToBottomOnInitialMessages
    >
      <div data-step-type="user_message">Restored conversation</div>
    </ScrollContainer>
  );

  const scrollElement = container.querySelector(
    '.overflow-y-auto > .overflow-y-auto'
  ) as HTMLDivElement;

  expect(scrollElement.scrollTop).toBe(0);
  animationFrameCallbacks.splice(0).forEach((callback) => callback(0));
  expect(scrollElement.scrollTop).toBe(1200);
  expect(scrollIntoView).toHaveBeenCalledWith({ block: 'end' });
  expect(autoScrollRef.current).toBe(true);

  scrollElement.scrollTop = 300;
  chatMessages.messages = [
    { id: 'restored-message' },
    { id: 'new-message' }
  ];
  rerender(
    <ScrollContainer
      autoScrollRef={autoScrollRef}
      autoScrollUserMessage
      scrollToBottomOnInitialMessages
    >
      <div>Restored conversation with another message</div>
    </ScrollContainer>
  );

  expect(scrollElement.scrollTop).toBe(300);
});
