import { Routes, Route, Navigate } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout.jsx';
import { AdminLayout } from '../layouts/AdminLayout.jsx';
import { AuthLayout } from '../layouts/AuthLayout.jsx';
import { ProtectedRoute } from '../components/common/ProtectedRoute.jsx';
import HomePage from '../features/home/HomePage.jsx';
import AboutPage from '../features/about/AboutPage.jsx';
import ToursPage from '../features/tours/ToursPage.jsx';
import TourDetailsPage from '../features/tours/TourDetailsPage.jsx';
import DestinationsPage from '../features/destinations/DestinationsPage.jsx';
import DestinationDetailsPage from '../features/destinations/DestinationDetailsPage.jsx';
import TripBuilderPage from '../features/trip-builder/TripBuilderPage.jsx';
import BookingLookupPage from '../features/booking/BookingLookupPage.jsx';
import BookingConfirmationPage from '../features/booking/BookingConfirmationPage.jsx';
import GalleryPage from '../features/gallery/GalleryPage.jsx';
import ContactPage from '../features/contact/ContactPage.jsx';
import LoginPage from '../features/auth/LoginPage.jsx';
import RegisterPage from '../features/account/RegisterPage.jsx';
import AccountLoginPage from '../features/account/LoginPage.jsx';
import VerifyPage from '../features/account/VerifyPage.jsx';
import MyAccountPage from '../features/account/MyAccountPage.jsx';

import DashboardPage from '../features/admin/dashboard/DashboardPage.jsx';
import BookingListPage from '../features/admin/bookings/BookingListPage.jsx';
import BookingDetailsPage from '../features/admin/bookings/BookingDetailsPage.jsx';
import TourListPage from '../features/admin/tours/TourListPage.jsx';
import TourFormPage from '../features/admin/tours/TourFormPage.jsx';
import DestinationListPage from '../features/admin/destinations/DestinationListPage.jsx';
import ActivityListPage from '../features/admin/activities/ActivityListPage.jsx';
import TransportationListPage from '../features/admin/transportation/TransportationListPage.jsx';
import StartingLocationsPage from '../features/admin/starting-locations/StartingLocationsPage.jsx';
import WhatsAppPage from '../features/admin/whatsapp/WhatsAppPage.jsx';
import PricingRulesPage from '../features/admin/pricing/PricingRulesPage.jsx';
import CurrencySettings from '../features/admin/pricing/CurrencySettings.jsx';
import AvailabilityCalendarPage from '../features/admin/availability/AvailabilityCalendarPage.jsx';
import CustomerListPage from '../features/admin/customers/CustomerListPage.jsx';
import GalleryManagementPage from '../features/admin/gallery/GalleryManagementPage.jsx';
import ReviewManagementPage from '../features/admin/reviews/ReviewManagementPage.jsx';
import ExternalProfilesPage from '../features/admin/external-profiles/ExternalProfilesPage.jsx';
import GeneralSettingsPage from '../features/admin/settings/GeneralSettingsPage.jsx';
import ReportsPage from '../features/admin/reports/ReportsPage.jsx';
import GuideProfilePage from '../features/admin/guide-profile/GuideProfilePage.jsx';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/tours" element={<ToursPage />} />
        <Route path="/tours/:slug" element={<TourDetailsPage />} />
        <Route path="/destinations" element={<DestinationsPage />} />
        <Route path="/destinations/:slug" element={<DestinationDetailsPage />} />
        <Route path="/trip-builder" element={<TripBuilderPage />} />
        <Route path="/booking/:reference" element={<BookingLookupPage />} />
        <Route path="/booking/:reference/confirmed" element={<BookingConfirmationPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/account/register" element={<RegisterPage />} />
        <Route path="/account/login" element={<AccountLoginPage />} />
        <Route path="/account/verify" element={<VerifyPage />} />
        <Route path="/my-account" element={<ProtectedRoute role="customer" loginPath="/account/login"><MyAccountPage /></ProtectedRoute>} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="/admin/login" element={<LoginPage />} />
      </Route>

      <Route element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<DashboardPage />} />
        <Route path="/admin/bookings" element={<BookingListPage />} />
        <Route path="/admin/bookings/:id" element={<BookingDetailsPage />} />
        <Route path="/admin/tours" element={<TourListPage />} />
        <Route path="/admin/tours/new" element={<TourFormPage />} />
        <Route path="/admin/tours/:id/edit" element={<TourFormPage />} />
        <Route path="/admin/destinations" element={<DestinationListPage />} />
        <Route path="/admin/activities" element={<ActivityListPage />} />
        <Route path="/admin/transportation" element={<TransportationListPage />} />
        <Route path="/admin/starting-locations" element={<StartingLocationsPage />} />
        <Route path="/admin/pricing" element={<PricingRulesPage />} />
        <Route path="/admin/currencies" element={<CurrencySettings />} />
        <Route path="/admin/availability" element={<AvailabilityCalendarPage />} />
        <Route path="/admin/customers" element={<CustomerListPage />} />
        <Route path="/admin/gallery" element={<GalleryManagementPage />} />
        <Route path="/admin/reviews" element={<ReviewManagementPage />} />
        <Route path="/admin/external-profiles" element={<ExternalProfilesPage />} />
        <Route path="/admin/guide-profile" element={<GuideProfilePage />} />
        <Route path="/admin/settings" element={<GeneralSettingsPage />} />
        <Route path="/admin/whatsapp" element={<WhatsAppPage />} />
        <Route path="/admin/reports" element={<ReportsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
