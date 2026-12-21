import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "@/components/ErrorBoundary";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CartProvider } from "@/contexts/CartContext";
import { Toaster } from "@/components/ui/sonner";
import Home from "@/pages/Home";
import Products from "@/pages/Products";
import ProductDetail from "@/pages/ProductDetail";
import Cart from "@/pages/Cart";
import Checkout from "@/pages/Checkout";
import Admin from "@/pages/Admin";
import AdminOrders from "@/pages/AdminOrders";
import OrderTracking from "@/pages/OrderTracking";
import Contact from "@/pages/Contact";
import About from "@/pages/About";
import AdminProducts from "@/pages/AdminProducts";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import OAuthCallback from "@/pages/OAuthCallback";
import Profile from "@/pages/Profile";
import AffiliateDashboard from "@/pages/AffiliateDashboard";
import AdminAdmins from "@/pages/AdminAdmins";
import AdminApiSettings from "@/pages/AdminApiSettings";
import AdminBanners from "@/pages/admin/AdminBanners";
import AdminCategories from "@/pages/admin/AdminCategories";
import AdminPopups from "@/pages/admin/AdminPopups";
import AdminSettings from "@/pages/admin/AdminSettings";
import AdminBlogPosts from "@/pages/admin/AdminBlogPosts";
import AdminApprovePosts from "@/pages/admin/AdminApprovePosts";
import AdminApproveComments from "@/pages/admin/AdminApproveComments";
import AdminComments from "@/pages/admin/AdminComments";
import AdminPostStats from "@/pages/admin/AdminPostStats";
import AdminDashboard from "@/pages/admin/Dashboard";
import BlogDashboard from "@/pages/admin/BlogDashboard";
import AdminInvoices from "@/pages/admin/AdminInvoices";
import AdminNotifications from "@/pages/admin/AdminNotifications";
import AdminSocialLinks from "@/pages/admin/AdminSocialLinks";
import CategoryBlog from "@/pages/CategoryBlog";
import Privacy from "@/pages/Privacy";
import Terms from "@/pages/Terms";
import Support from "@/pages/Support";
import AIChatAssistant from "@/components/AIChatAssistant";
import Blog from "@/pages/Blog";
import BlogPost from "@/pages/BlogPost";
import SubmitPost from "@/pages/SubmitPost";
import CreatorProfile from "@/pages/CreatorProfile";
import BlogSearch from "@/pages/BlogSearch";
import Trending from "@/pages/Trending";
import TestToast from "@/pages/TestToast";
import AdminSalesCounter from "@/pages/AdminSalesCounter";
import AdminAffiliates from "@/pages/admin/Affiliates";
import AdminEmailGenerator from "@/pages/admin/AdminEmailGenerator";
import AdminMarketing from "@/pages/admin/Marketing";
import OrderSuccess from "@/pages/OrderSuccess";
import PublicInvoiceDownload from "@/pages/PublicInvoiceDownload";
import ProductFeedManager from "@/pages/ProductFeedManager";
import SiteMotionLayer from "@/components/SiteMotionLayer";
import PublicExperience from "@/components/PublicExperience";
import ScrollToTop from "@/components/ScrollToTop";

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/produtos"} component={Products} />
      <Route path={"/produto/:slug"} component={ProductDetail} />
      <Route path={"/carrinho"} component={Cart} />
      <Route path={"/checkout"} component={Checkout} />
      <Route path={"/sucesso"} component={OrderSuccess} />
      <Route path={"/acompanhar-pedido"} component={OrderTracking} />
      <Route path={"/admin"} component={Admin} />
      <Route path={"/admin/dashboard"} component={AdminDashboard} />
      <Route path={"/admin/blog-dashboard"} component={BlogDashboard} />
      <Route path={"/admin/faturas"} component={AdminInvoices} />
      <Route path={"/admin/notificacoes"} component={AdminNotifications} />
      <Route path={"/admin/email-generator"} component={AdminEmailGenerator} />
      <Route path={"/admin/marketing"} component={AdminMarketing} />
      <Route path={"/admin/pedidos"} component={AdminOrders} />
      <Route path={"/admin/banners"} component={AdminBanners} />
      <Route path={"/admin/produtos"} component={AdminProducts} />
      <Route path={"/admin/admins"} component={AdminAdmins} />
      <Route path={"/admin/api-settings"} component={AdminApiSettings} />
      <Route path={"/admin/categorias"} component={AdminCategories} />
      <Route path={"/admin/popups"} component={AdminPopups} />
      <Route path={"/admin/configuracoes"} component={AdminSettings} />
      <Route path={"/admin/blog"} component={AdminBlogPosts} />
      <Route path={"/admin/aprovar-posts"} component={AdminApprovePosts} />
      <Route path={"/admin/aprovar-comentarios"} component={AdminApproveComments} />
      <Route path={"/admin/comentarios"} component={AdminComments} />
      <Route path={"/admin/estatisticas"} component={AdminPostStats} />
      <Route path={"/admin/redes-sociais"} component={AdminSocialLinks} />
      <Route path={"/admin/contador-vendas"} component={AdminSalesCounter} />
      <Route path={"/admin/afiliados"} component={AdminAffiliates} />
      <Route path={"/login"} component={Login} />
      <Route path={"/registro"} component={Register} />
      <Route path={"/register"} component={Register} />
      <Route path={"/oauth/callback"} component={OAuthCallback} />
      <Route path={"/perfil"} component={Profile} />
      <Route path={"/afiliados"} component={AffiliateDashboard} />
      <Route path={"/pedido"} component={OrderTracking} />
      <Route path={"/pedido/:orderNumber"} component={OrderTracking} />
      <Route path={"/contato"} component={Contact} />
      <Route path={"/sobre"} component={About} />
      <Route path={"/blog"} component={Blog} />
      <Route path={"/blog/post/:slug"} component={BlogPost} />
      <Route path={"/blog/categoria/:slug"} component={CategoryBlog} />
      <Route path={"/blog/autor/:id"} component={CreatorProfile} />
      <Route path={"/creator/:id"} component={CreatorProfile} />
      <Route path={"/blog/busca"} component={BlogSearch} />
      <Route path={"/blog/trending"} component={Trending} />
      <Route path={"/blog/enviar"} component={SubmitPost} />
      <Route path={"/privacidade"} component={Privacy} />
      <Route path={"/termos"} component={Terms} />
      <Route path={"/suporte"} component={Support} />
      <Route path={"/admin/product-feed"} component={ProductFeedManager} />
      <Route path={"/baixar-fatura"} component={PublicInvoiceDownload} />
      <Route path={"/:orderNumber/fatura"} component={PublicInvoiceDownload} />
      <Route path={"/test-toast"} component={TestToast} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider switchable={true}>
      <CartProvider>
        <TooltipProvider>
          <ErrorBoundary>
            <PublicExperience>
              <ScrollToTop />
              <Router />
            </PublicExperience>
            <SiteMotionLayer />
            <AIChatAssistant />
            <Toaster position="top-right" richColors />
          </ErrorBoundary>
        </TooltipProvider>
      </CartProvider>
    </ThemeProvider>
  );
}

export default App;
