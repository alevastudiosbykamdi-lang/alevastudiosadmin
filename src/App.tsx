import "./App.css";
import { Routes, Route } from "react-router-dom";
import DashboardLayout from "./components/layouts/admin-layout/Index";
import ResearchPage from "./pages/admin/collections/Index";
// import { RedirectIfAuthed } from "./componesnts/RequireAuth";
import LogIn from "./pages/auth/LogIn";
import CreateProductPage from "./pages/admin/quotes/Products";
import UserManagement from "./pages/admin/user-management/Index";
import QuotesPage from "./pages/admin/quotes/Index";
import CartOrdersPage from "./pages/admin/cart/Index";
import ProductsPage from "./pages/admin/products/Index";
import Analytics from "./pages/admin/analytics/Index";
// import CustomizationsPage from "./pages/admin/customizations/Index";
import ProductDetailsPages from "./pages/admin/products/product-details/Index";
import MeasurementPage from "./pages/admin/measurements/Index";
import EditBlog from "./pages/admin/content-management/create/new-blog/Index";
// import ContentManagement from "./pages/admin/content-management/Index";

import AnalyticsPage from "./pages/admin/analytics/Index";
import { RequireAuth } from "./components/RequireAuth";
import HomePage from "./pages/admins/website/home/Index";
import AboutPage from "./pages/admins/website/home/About";
import HeroPage from "./pages/admins/website/home/Hero";
import MomentsPage from "./pages/admins/website/home/Moments";
import ServicesPage from "./pages/admins/website/home/Services/Index";
import GalleryPage from "./pages/admins/website/home/gallery/Index";
import BlogPage from "./pages/admins/website/content-management/Index";
import BookingsPage from "./pages/admins/website/bookings/Index";
import ContactPage from "./pages/admins/contact/Index";
import ComingSoonPage from "./components/shared/ComingSoon";
import ServiceDetailPage from "./pages/admins/website/home/Services/service-detail/Index";
import StudioBookingDetailPage from "./pages/admins/website/bookings/booking-details/Index";
import ServiceMakeupPage from "./pages/admins/services/makeup/Index";
import SettingsPage from "./pages/admins/settings/Index";
import MakeupDetailsPage from "./pages/admins/services/makeup/MakeupDetails";
import { AdminSharedServiceBookings } from "./pages/admins/services/SharedBookings";
import OverviewPage from "./pages/admins/book-keeping/overview/Index";
import IncomePage from "./pages/admins/book-keeping/Income/Index";
import ExpensePage from "./pages/admins/book-keeping/expense/Index";
import TransactionsPage from "./pages/admins/book-keeping/transactions/Index";
import Reports from "./pages/admins/book-keeping/Reports/Index";
import Vendors from "./pages/admins/book-keeping/vendors/Index";
import RecurringBills from "./pages/admins/book-keeping/recurring-bills/Index";
import FinancialAccounts from "./pages/admins/book-keeping/accounts/Index";
import Budgets from "./pages/admins/book-keeping/budgets/Index";
import Refunds from "./pages/admins/book-keeping/refunds/Index";
import ActivityHistory from "./pages/admins/book-keeping/history/Index";
function App() {
  return (
    <Routes>
      <Route path="/" element={<LogIn />} />

      <Route element={<RequireAuth />}>
        <Route element={<DashboardLayout />}>
          <Route path="/home" element={<AnalyticsPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/moments" element={<MomentsPage />} />
          <Route path="/hero" element={<HeroPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route
            path="/makeup-booking"
            element={<AdminSharedServiceBookings type={"makeup"} />}
          />
          <Route
            path="/rental-booking"
            element={<AdminSharedServiceBookings type={"rentals"} />}
          />
          <Route
            path="/video-booking"
            element={<AdminSharedServiceBookings type={"videography"} />}
          />
          <Route path="/create-services/:id" element={<ServiceDetailPage />} />
          <Route path="/create-services" element={<ServiceDetailPage />} />

          <Route path="/gallery" element={<GalleryPage />} />
          {/* <Route path="/book-keeping" element={<BookkeepingPage />} /> */}
          <Route path="/bookings" element={<BookingsPage />} />
          <Route path="/user" element={<ContactPage />} />
          <Route path="/settings" element={<ComingSoonPage />} />
          <Route path="/clients" element={<ComingSoonPage />} />
          <Route path="/testimonials" element={<ComingSoonPage />} />
          <Route path="/staff" element={<ComingSoonPage />} />
          <Route path="/service/:type" element={<ServiceMakeupPage />} />
          <Route path="/service/:type/create" element={<MakeupDetailsPage />} />
          <Route
            path="/service/:type/create/:id"
            element={<MakeupDetailsPage />}
          />
          <Route path="/makeup-booking" element={<ComingSoonPage />} />
          <Route
            path="/bookings/:bookingId"
            element={<StudioBookingDetailPage />}
          />
          <Route path="/create" element={<CreateProductPage />} />

          <Route path="/user" element={<UserManagement />} />
          <Route path="/cart" element={<CartOrdersPage />} />

          <Route path="/quotes" element={<QuotesPage />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products-details" element={<ProductDetailsPages />} />
          <Route
            path="/products-details/:id"
            element={<ProductDetailsPages />}
          />
          <Route path="/collections" element={<ResearchPage />} />
          {/* <Route path="/settings" element={<SettingsPage />} /> */}
          <Route path="/customization" element={<HomePage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/custmomization" element={<HomePage />} />
          <Route path="/measurement" element={<MeasurementPage />} />
          <Route path="/content-management" element={<BlogPage />} />
          <Route
            path="/content-management/edit-content/blog/:id"
            element={<EditBlog />}
          />


          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/income" element={<IncomePage />} />
          <Route path="/expense" element={<ExpensePage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/vendors" element={<Vendors />} />
          <Route path="/recurring" element={<RecurringBills />} />
          <Route path="/accounts" element={<FinancialAccounts />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/refunds" element={<Refunds />} />
          <Route path="/activity" element={<ActivityHistory />} />

        </Route>
      </Route>
    </Routes>
  );
}

export default App;
