from django.urls import path, include
#from debug_toolbar.toolbar import debug_toolbar_urls 
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from django.views.decorators.csrf import csrf_exempt  # 🔥 ONGEZA HII JUU!
from api.views import (
    CategoryViewSet, OrderItemViewSet, SubCategoryViewSet, ProductsEngineViewSet,
    LeafCategoryViewSet, AdvertisementViewSet,
    StoreEngineViewSet, ProductMediaViewSet, MessageViewSet,
    RegisterView, ProfileView,
    ShippingMethodViewSet, BrandViewSet, LeadViewSet,
    ProductVariationViewSet, 
    ChangePasswordView, DeleteAccountView,
    ChangeEmailView, PasswordResetView,
    OrderViewSet,
    PasswordResetRequestView, PasswordResetVerifyView,
    AllStoresView, # 🔥 ONGEZA HII

    SellerOTPRequestView,
    SellerOTPVerifyView,
    GoogleAuthView,
    SupplierLogoutView,
    AdminStoreApprovalViewSet,
    NearbyProductsView,
    NearbyStoresView,  # 🔥 ONGEZA HII
    TrackVisitView,      # 🔥 ONGEZA HII
    AdminAnalyticsView,
    StoreStatusViewSet,
    ProductReviewViewSet,  
    NotificationViewSet,
    AgentViewSet,
    UploadIdImageView,
    UploadSelfieView,
    StoreAgentRequestViewSet,
    CouponViewSet,
    FavoriteViewSet,  
)

router = DefaultRouter()
router.register(r'categories', CategoryViewSet)
router.register(r'subcategories', SubCategoryViewSet)
router.register(r'products', ProductsEngineViewSet)
router.register(r'leaf-categories', LeafCategoryViewSet)
router.register(r'advertisements', AdvertisementViewSet)
router.register(r'stores', StoreEngineViewSet)
router.register(r'product-media', ProductMediaViewSet)
router.register(r'messages', MessageViewSet)
router.register(r'shipping-methods', ShippingMethodViewSet)
router.register(r'brands', BrandViewSet)
router.register(r'leads', LeadViewSet)
router.register(r'product-variations', ProductVariationViewSet)
router.register(r'orders', OrderViewSet)
router.register(r'order-items', OrderItemViewSet)
router.register(r'admin/stores', AdminStoreApprovalViewSet, basename='admin-store-approval')
router.register(r'store-statuses', StoreStatusViewSet)
router.register(r'product-reviews', ProductReviewViewSet)  # 🔥 ONGEZA HII
router.register(r'agents', AgentViewSet, basename='agents')
router.register(r'store-agent-requests', StoreAgentRequestViewSet, basename='store-agent-requests')
router.register(r'coupons', CouponViewSet, basename='coupons')
router.register(r'favorites', FavoriteViewSet, basename='favorites')




urlpatterns = [
    path('seller/otp/request/', SellerOTPRequestView.as_view(), name='seller_otp_request'),
    path('seller/otp/verify/', SellerOTPVerifyView.as_view(), name='seller_otp_verify'),
    path('supplier/logout/', SupplierLogoutView.as_view(), name='supplier_logout'),
    
    path('stores/all/', AllStoresView.as_view(), name='all-stores'),
    path('', include(router.urls)),
    path('register/', RegisterView.as_view(), name='register'),
    path('profile/', ProfileView.as_view(), name='profile'),
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    # 🔥 MIPANGILIO YA AKIUNTI:
    path('change-email/', ChangeEmailView.as_view(), name='change_email'),
    path('password-reset/', PasswordResetView.as_view(), name='password_reset'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),
    path('delete-account/', DeleteAccountView.as_view(), name='delete_account'),
      # 🔥 ENDPOINTS ZA FORGOT PASSWORD (MPYA):
    path('password-reset/request/', PasswordResetRequestView.as_view(), name='password_reset_request'),
    path('password-reset/verify/', PasswordResetVerifyView.as_view(), name='password_reset_verify'),
     # 🔥 Google Login Endpoints
    path('auth/', include('dj_rest_auth.urls')),  # Login, Logout, Password Reset
    path('auth/registration/', include('dj_rest_auth.registration.urls')),  # Registration
    path('auth/google/', GoogleAuthView.as_view(), name='google_auth'),
    path('nearby-products/', NearbyProductsView.as_view(), name='nearby-products'),
    path('nearby-stores/', NearbyStoresView.as_view(), name='nearby-stores'),  # 🔥 ONGEZA HII
    path('track-visit/', TrackVisitView.as_view(), name='track-visit'),
    path('admin/analytics/', AdminAnalyticsView.as_view(), name='admin-analytics'),
    path('store-statuses/<uuid:pk>/increment-view/', StoreStatusViewSet.as_view({'post': 'increment_view'}), name='status-increment-view'),
    path('notifications/', NotificationViewSet.as_view({'get': 'list'}), name='notifications'),
    path('upload-id/', UploadIdImageView.as_view(), name='upload-id'),
    path('upload-selfie/', UploadSelfieView.as_view(), name='upload-selfie'),

]

from django.conf import settings
from django.conf.urls.static import static
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# 🔥 BADILISHA HAPA: Ingiza ndani ya if settings.DEBUG
if settings.DEBUG:
    from debug_toolbar.toolbar import debug_toolbar_urls
    urlpatterns += debug_toolbar_urls()