import { act, renderHook, waitFor } from '@testing-library/react';
import { useContactForm } from './useContactForm';

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(window, 'alert').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function fillValid(result: { current: ReturnType<typeof useContactForm> }) {
  act(() => {
    result.current.onFieldChange('name', 'Dana');
    result.current.onFieldChange('email', 'dana@example.com');
    result.current.onFieldChange('phone', '4045551234');
    result.current.onFieldChange('message', 'Can you play our party?');
  });
}

test('an incomplete form shows an inline error and sends nothing', async () => {
  const { result } = renderHook(() => useContactForm());
  await act(() => result.current.onSubmit());
  expect(result.current.error).toBe('Please fill out all fields.');
  expect(fetchMock).not.toHaveBeenCalled();
  expect(window.alert).not.toHaveBeenCalled();
});

test('a valid form posts to /api/contact with the spam fields, then flashes success and clears', async () => {
  fetchMock.mockResolvedValue(new Response('{"ok":true}', { status: 200 }));
  const { result } = renderHook(() => useContactForm());
  fillValid(result);
  await act(() => result.current.onSubmit());
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe('/api/contact');
  expect(init.method).toBe('POST');
  const body = JSON.parse(init.body as string);
  expect(body).toMatchObject({ name: 'Dana', email: 'dana@example.com', phone: '(404) 555-1234', company: '' });
  expect(typeof body.elapsedMs).toBe('number');
  expect(result.current.showSuccessFlash).toBe(true);
  expect(result.current.formData).toEqual({ name: '', email: '', phone: '', message: '' });
  expect(result.current.error).toBeNull();
});

test("the server's error message is shown inline", async () => {
  fetchMock.mockResolvedValue(new Response('{"error":"Too many messages, please try again in a few minutes."}', { status: 429 }));
  const { result } = renderHook(() => useContactForm());
  fillValid(result);
  await act(() => result.current.onSubmit());
  expect(result.current.error).toBe('Too many messages, please try again in a few minutes.');
  expect(result.current.showSuccessFlash).toBe(false);
});

test('a network failure falls back to a message naming the band email', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
  const { result } = renderHook(() => useContactForm());
  fillValid(result);
  await act(() => result.current.onSubmit());
  expect(result.current.error).toContain('marsprojectatl@gmail.com');
});

test('a double click sends only once', async () => {
  let resolve!: (r: Response) => void;
  fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
  const { result } = renderHook(() => useContactForm());
  fillValid(result);
  await act(async () => {
    void result.current.onSubmit();
    void result.current.onSubmit();
  });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await act(async () => resolve(new Response('{"ok":true}', { status: 200 })));
  await waitFor(() => expect(result.current.isSubmitting).toBe(false));
});

test('editing a field clears the error', async () => {
  const { result } = renderHook(() => useContactForm());
  await act(() => result.current.onSubmit());
  expect(result.current.error).not.toBeNull();
  act(() => result.current.onFieldChange('name', 'D'));
  expect(result.current.error).toBeNull();
});

test('the honeypot value is sent as company', async () => {
  fetchMock.mockResolvedValue(new Response('{"ok":true}', { status: 200 }));
  const { result } = renderHook(() => useContactForm());
  fillValid(result);
  act(() => result.current.setHoneypot('Acme SEO'));
  await act(() => result.current.onSubmit());
  expect(JSON.parse((fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string).company).toBe('Acme SEO');
});
