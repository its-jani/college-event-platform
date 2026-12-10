import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

const mockEvents = [
  {
    id: 1,
    title: 'Hackathon Night',
    club_name: 'Coding Club',
    date: 'Nov 10',
    venue: 'Lab 1',
    description: 'Build projects',
  },
  {
    id: 2,
    title: 'Poetry Slam',
    club_name: 'Literary Society',
    date: 'Nov 12',
    venue: 'Auditorium',
    description: 'Read poems aloud',
  },
];

const okResponse = (data) => Promise.resolve({ ok: true, json: () => Promise.resolve(data) });

beforeEach(() => {
  global.fetch = jest.fn(() => okResponse([]));
});

afterEach(() => {
  jest.clearAllMocks();
});

test('renders the header and the empty state', async () => {
  render(<App />);

  expect(screen.getByRole('heading', { name: /campus event hub/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /post new event/i })).toBeInTheDocument();
  expect(await screen.findByText(/no upcoming events listed yet/i)).toBeInTheDocument();
});

test('shows an error banner with a working retry button when the API fails', async () => {
  global.fetch = jest
    .fn()
    .mockRejectedValueOnce(new Error('Network down'))
    .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockEvents) });

  render(<App />);

  expect(await screen.findByText(/could not load events/i)).toBeInTheDocument();
  expect(screen.queryByText(/no upcoming events listed yet/i)).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /retry/i }));

  expect(await screen.findByText('Hackathon Night')).toBeInTheDocument();
  expect(screen.queryByText(/could not load events/i)).not.toBeInTheDocument();
});

test('filters events by search term and club pill', async () => {
  global.fetch = jest.fn(() => okResponse(mockEvents));

  render(<App />);

  expect(await screen.findByText('Hackathon Night')).toBeInTheDocument();
  expect(screen.getByText('Poetry Slam')).toBeInTheDocument();

  const search = screen.getByRole('searchbox', { name: /search events/i });

  fireEvent.change(search, { target: { value: 'auditorium' } });
  expect(screen.queryByText('Hackathon Night')).not.toBeInTheDocument();
  expect(screen.getByText('Poetry Slam')).toBeInTheDocument();

  fireEvent.change(search, { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Coding Club' }));
  expect(screen.getByText('Hackathon Night')).toBeInTheDocument();
  expect(screen.queryByText('Poetry Slam')).not.toBeInTheDocument();
});
