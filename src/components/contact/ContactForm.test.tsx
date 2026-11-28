import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ContactForm from './ContactForm';

const fetchMock = vi.fn();

async function fillForm() {
  fireEvent.change(screen.getByRole('textbox', { name: /Your name/ }), {
    target: { value: 'Test visitor' },
  });
  fireEvent.change(screen.getByRole('textbox', { name: /Your email/ }), {
    target: { value: 'visitor@example.com' },
  });
  fireEvent.change(screen.getByRole('textbox', { name: /Subject/ }), {
    target: { value: 'Collaboration' },
  });
  fireEvent.change(screen.getByRole('textbox', { name: /Your message/ }), {
    target: { value: 'Let’s discuss a new engineering project.' },
  });
}

describe('contact form', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_WEB3FORMS_ACCESS_KEY', 'test-form-key');
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it('blocks empty required fields before attempting delivery', async () => {
    const user = userEvent.setup();
    render(<ContactForm />);
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(screen.getByRole('form', { name: 'Send Ronnie a message' })).toBeInvalid();
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('rejects a malformed visitor email', async () => {
    const user = userEvent.setup();
    render(<ContactForm />);
    await user.type(screen.getByRole('textbox', { name: /Your name/ }), 'Test visitor');
    await user.type(screen.getByRole('textbox', { name: /Your email/ }), 'invalid-email');
    await user.type(screen.getByRole('textbox', { name: /Subject/ }), 'An interesting project');
    await user.type(
      screen.getByRole('textbox', { name: /Your message/ }),
      'I would like to discuss an engineering project.',
    );
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(screen.getByRole('textbox', { name: /Your email/ })).toBeInvalid();
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled();
  });

  it('sends once, waits for acceptance, and clears fields only on success', async () => {
    let resolve!: (value: unknown) => void;
    fetchMock.mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );
    render(<ContactForm />);
    await fillForm();
    const form = screen.getByRole('form', { name: 'Send Ronnie a message' });
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Sending…' })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Sending your message');
    const [endpoint, request] = fetchMock.mock.calls[0];
    expect(endpoint).toBe('https://api.web3forms.com/submit');
    expect(request.method).toBe('POST');
    expect(JSON.parse(request.body)).toEqual({
      access_key: 'test-form-key',
      from_name: 'Ronnie’s portfolio',
      name: 'Test visitor',
      email: 'visitor@example.com',
      subject: 'Collaboration',
      message: 'Let’s discuss a new engineering project.',
    });
    resolve({ ok: true, json: async () => ({ success: true }) });
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Thank you! Looking forward to seeing you soon.',
      ),
    );
    expect(screen.getByRole('textbox', { name: /Your message/ })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled();
  });

  it.each([
    [
      'provider rejection',
      () => Promise.resolve({ ok: true, json: async () => ({ success: false }) }),
    ],
    ['HTTP error', () => Promise.resolve({ ok: false, json: async () => ({ success: true }) })],
    ['network failure', () => Promise.reject(new Error('Offline'))],
    [
      'invalid response',
      () =>
        Promise.resolve({
          ok: true,
          json: async () => {
            throw new Error('Invalid JSON');
          },
        }),
    ],
  ])('preserves the message on %s and allows retrying', async (_name, response) => {
    fetchMock.mockImplementationOnce(response);
    render(<ContactForm />);
    await fillForm();
    fireEvent.submit(screen.getByRole('form'));
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t send your message');
    expect(screen.getByRole('textbox', { name: /Your message/ })).toHaveValue(
      'Let’s discuss a new engineering project.',
    );
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled();
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });
    fireEvent.submit(screen.getByRole('form'));
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Thank you! Looking forward to seeing you soon.',
      ),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not contact the provider when the access key is missing', async () => {
    vi.stubEnv('VITE_WEB3FORMS_ACCESS_KEY', '');
    render(<ContactForm />);
    await fillForm();
    fireEvent.submit(screen.getByRole('form'));
    expect(screen.getByRole('alert')).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: /Your message/ })).not.toHaveValue('');
  });
});
