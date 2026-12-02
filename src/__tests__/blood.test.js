import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { SiteProvider } from '../context/SiteContext';
import BloodDonorsPage from '../pages/BloodDonorsPage';
import { mockFetch } from '../testing/fixtures';

const renderPage = (path = '/blood-donors') =>
  render(
    <LanguageProvider>
      <SiteProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/blood-donors" element={<BloodDonorsPage />} />
            <Route path="/blood-donors/:group" element={<BloodDonorsPage />} />
          </Routes>
        </MemoryRouter>
      </SiteProvider>
    </LanguageProvider>
  );

const DONORS = [{ id: 1, full_name: 'Rahul Kumar', blood_group: 'A+', district: 'pithoragarh', area: 'Silthaam', available: true, share_phone: true, mobile: '9876543210' },
  { id: 2, full_name: 'Private Person', blood_group: 'A+', district: 'pithoragarh', area: 'Town', available: true, share_phone: false, mobile: '98XXXXXX11' }];

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('soar-lang', 'en');
});

test('registration form is built from the admin form definition (custom fields included)', async () => {
  mockFetch({ '/api/donors': [] });
  renderPage();
  const form = await screen.findByTestId('donor-form');
  expect(form).toHaveTextContent('Blood Donor Registration Form');
  expect(screen.getByPlaceholderText('Enter your name')).toBeInTheDocument();
  expect(screen.getByPlaceholderText('Your job')).toBeInTheDocument(); // admin-added field
  expect(form).toHaveTextContent('Occupation');
});

test('client-side validation blocks incomplete submissions', async () => {
  const f = mockFetch({ '/api/donors': [] });
  renderPage();
  await screen.findByTestId('donor-form');
  fireEvent.click(screen.getByTestId('donor-submit'));
  expect(await screen.findByText('Please fix the highlighted fields.')).toBeInTheDocument();
  expect(f.mock.calls.some(([, o]) => o && o.method === 'POST')).toBe(false);
});

test('valid submission is POSTed with all answers (including custom field)', async () => {
  let posted;
  mockFetch({ 'GET /api/donors': [], 'POST /api/donors': (o) => { posted = JSON.parse(o.body); return { __status: 201, ok: true, status: 'pending' }; } });
  renderPage();
  await screen.findByTestId('donor-form');
  fireEvent.change(screen.getByPlaceholderText('Enter your name'), { target: { value: 'Asha Devi' } });
  fireEvent.click(screen.getByTestId('donor-form').querySelectorAll('.bg-btn')[4]); // O+
  fireEvent.change(screen.getByPlaceholderText('10-digit mobile number'), { target: { value: '98123 45678' } });
  fireEvent.change(screen.getByPlaceholderText('Your job'), { target: { value: 'Teacher' } });
  fireEvent.click(screen.getByLabelText(/I agree/));
  fireEvent.click(screen.getByTestId('donor-submit'));
  expect(await screen.findByTestId('donor-success')).toBeInTheDocument();
  expect(posted).toMatchObject({ full_name: 'Asha Devi', blood_group: 'O+', district: 'pithoragarh', mobile: '9812345678', available: 'yes', occupation: 'Teacher', consent: true });
});

test('directory: contact button only for donors who consented', async () => {
  mockFetch({ '/api/donors': DONORS });
  renderPage('/blood-donors/a-positive');
  const list = await screen.findByTestId('donor-list');
  expect(list).toHaveTextContent('Rahul Kumar');
  expect(list).toHaveTextContent('Consent to contact');
  const call = list.querySelectorAll('a.btn-success');
  expect(call).toHaveLength(1);
  expect(call[0]).toHaveAttribute('href', 'tel:+919876543210');
  expect(list).toHaveTextContent('98XXXXXX11');
});

test('blood section is fully bilingual', async () => {
  localStorage.setItem('soar-lang', 'hi');
  mockFetch({ '/api/donors': DONORS });
  renderPage();
  await screen.findByTestId('donor-list');
  await waitFor(() => expect(screen.getByTestId('donor-form')).toHaveTextContent('रक्तदाता पंजीकरण फॉर्म'));
  for (const s of ['1. अपना जिला चुनें', '2. ब्लड ग्रुप चुनें', 'संपर्क करें', 'संपर्क की सहमति', 'उपलब्धता की पुष्टि जरूरी', 'व्यवसाय']) {
    expect(document.body).toHaveTextContent(s);
  }
});
