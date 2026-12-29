from rest_framework import viewsets, filters, mixins, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAuthenticatedOrReadOnly, IsAdminUser
from rest_framework.pagination import LimitOffsetPagination
from django_filters.rest_framework import DjangoFilterBackend
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.contrib.auth import authenticate, update_session_auth_hash
from django.core.mail import send_mail  # 🔥 ONGEZA HII
from django.conf import settings  # 🔥 ONGEZA HII
import random  # 🔥 ONGEZA HII
from django.utils import timezone  # 🔥 ONGEZA HII
from datetime import timedelta  # 🔥 ONGEZA HII
from products.models import OTPModel, Profile
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.parsers import MultiPartParser, FormParser
import cloudinary.uploader
import math
from django.db.models import Count, Sum, Q, Avg
from django.db.models import Count 
 # ==========================================
# 🔥 6. VIEWS ZA ANALYTICS (SITE VISITS)
# ==========================================
from django.db.models.functions import TruncDate
from django.utils import timezone
from datetime import timedelta
from rest_framework.parsers import MultiPartParser, FormParser # 🔥 Ongeza hii juu
import requests
import os






# Juu ya file
import google.auth
import google.auth.transport.requests
import google.oauth2.id_token

import requests





# 🔥 MODELS IMPORTS:
from products.models import (
    Category, ProductVariation, SubCategory, ProductsEngine, LeafCategory, Advertisement, 
    StoreEngine, ProductMedia, Message, ShippingMethod, Brand, Lead, Order, OrderItem, 
      SiteVisit, StoreStatus, ProductReview, Agent, AgentReview, StoreAgentRequest, Coupon, Favorite,
)

# 🔥 ONGEZA HII IMPORT MUHIMU KABISA (Inaingiza ViewSet kutoka products.views):
from products.serializers import ProductsEngineSerializer
from products.serializers import StoreEngineSerializer
from products.serializers import ProductVariationSerializer




# 🔥 SERIALIZERS IMPORTS:
from .serializers import (
    CategorySerializer, SubCategorySerializer,
    LeafCategorySerializer, AdvertisementSerializer,
    ProductMediaSerializer, MessageSerializer, ProfileSerializer,
    ShippingMethodSerializer, BrandSerializer, LeadSerializer, OrderSerializer, 
    OrderItemSerializer, StoreStatusSerializer,  ProductReviewSerializer, 
    AgentSerializer, AgentReviewSerializer, StoreAgentRequestSerializer, CouponSerializer, FavoriteSerializer,
)

User = get_user_model()

# ==========================================
# 1. VIEWS ZA KATEGORIA (Hazibadiliki)
# ==========================================
class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]

class SubCategoryViewSet(viewsets.ModelViewSet):
    queryset = SubCategory.objects.all()
    serializer_class = SubCategorySerializer
    permission_classes = [AllowAny]

    # 🔥 ONGEZA HII METHOD (Inachuja kwa category AU category_id)!
    def get_queryset(self):
        queryset = super().get_queryset()
        
        # 1. Angalia kama Frontend imetuma 'category_id' (ndiyo inayotumika sasa)
        category_id = self.request.query_params.get('category_id')
        if category_id:
            queryset = queryset.filter(category=category_id)
            
        # 2. Angalia kama Frontend imetuma 'category' (kwa usalama wa baadae)
        category = self.request.query_params.get('category')
        if category:
            queryset = queryset.filter(category=category)
            
        return queryset

class LeafCategoryViewSet(viewsets.ModelViewSet):
    queryset = LeafCategory.objects.all()
    serializer_class = LeafCategorySerializer
    permission_classes = [AllowAny]
    pagination_class = LimitOffsetPagination  # ✅ ONGEZA HII - inapunguza data kubwa

    def get_queryset(self):
        queryset = super().get_queryset()
        
        # 1. Filter kwa sub_category (kwa subcategory moja)
        sub_cat = self.request.query_params.get('sub_category')
        if sub_cat:
            queryset = queryset.filter(sub_category=sub_cat)
            print(f"🔍 [FILTER] SubCategory: {sub_cat}, Results: {queryset.count()}")
            
        # 2. Filter kwa sub_category_id (kama frontend inatumia hili)
        sub_cat_id = self.request.query_params.get('sub_category_id')
        if sub_cat_id:
            queryset = queryset.filter(sub_category=sub_cat_id)
            print(f"🔍 [FILTER] SubCategory ID: {sub_cat_id}, Results: {queryset.count()}")
        
        # 3. Filter kwa parent category (kupitia subcategory)
        category_id = self.request.query_params.get('category_id')
        if category_id:
            queryset = queryset.filter(sub_category__category_id=category_id)
            print(f"🔍 [FILTER] Category: {category_id}, Results: {queryset.count()}")
        
        # 4. Search (hiari - kama unataka kutafuta kwa jina)
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(name__icontains=search)
            print(f"🔍 [SEARCH] Query: {search}, Results: {queryset.count()}")
            
        return queryset

    def retrieve(self, request, *args, **kwargs):
        leaf_id = kwargs.get('pk')
        print(f"🔍 [BACKEND DEBUG] LeafCategory retrieve called with ID: {leaf_id}")
        
        try:
            instance = self.get_object()
            serializer = self.get_serializer(instance)
            print(f"✅ [BACKEND] Leaf found: {instance.name} (ID: {instance.id})")
            return Response(serializer.data)
        except Exception as e:
            print(f"❌ [BACKEND ERROR] Failed to retrieve Leaf with ID {leaf_id}: {e}")
            raise e

class ProductsEngineViewSet(viewsets.ModelViewSet):
    # 🔥 TUMIA select_related NA prefetch_related HAPA
    queryset = ProductsEngine.objects.select_related(
        'store', 'user', 'leaf_category', 'parent_category', 'sub_category'
    ).prefetch_related(
        'variations', 'media' # Badilisha hivi kama majina ni tofauti kwenye models zako
    ).all()
    
    serializer_class = ProductsEngineSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    authentication_classes = [JWTAuthentication]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['store_id', 'leaf_category', 'parent_category', 'is_approved', 'sub_category','is_flash_sale', 'is_featured','original_price', 'created_at', 'order_count','views', 'average_rating', ]
    ordering_fields = ['views', 'price', 'created_at','order_count', 'discount']
    pagination_class = LimitOffsetPagination
    search_fields = ['name', 'description', 'sku']

    def get_queryset(self):
        # Hii inachukua queryset iliyo na select_related na prefetch_related kutoka juu
        queryset = super().get_queryset()
        
        original_price_gt = self.request.query_params.get('original_price__gt')
        
        if original_price_gt is not None:
            from django.db.models import F
            queryset = queryset.filter(original_price__gt=original_price_gt)
            queryset = queryset.filter(original_price__lt=F('price'))

        search = self.request.query_params.get('search')
        if search:
            from django.contrib.postgres.search import SearchVector, SearchQuery, SearchRank
            vector = SearchVector('name', weight='A')
            query = SearchQuery(search)
            queryset = queryset.annotate(
                rank=SearchRank(vector, query)
            ).filter(rank__gte=0.1).order_by('-rank')
        
        return queryset
    
    def perform_create(self, serializer):
        try:
            # 🔥 1. Hakikisha store_id imetumwa
            store_id = self.request.data.get('store_id')
            if not store_id:
                return Response(
                    {'error': 'store_id is required to create a product.'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # 🔥 2. Hakikisha mtumiaji ameingia na ana profile
            if not self.request.user.is_authenticated:
                return Response(
                    {'error': 'User must be authenticated.'}, 
                    status=status.HTTP_401_UNAUTHORIZED
                )
            
            serializer.save(
                user=self.request.user.profile,
                store_id=store_id
            )
        except Exception as e:
            # 🔥 3. Catch ya jumla kwa makosa yasiyotarajiwa
            print(f"❌ [perform_create] Error: {e}")
            return Response(
                {'error': f'Failed to create product: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['post'])
    def increment_views(self, request, pk=None):
        try:
            product = self.get_object()
            product.views += 1
            product.save()
            return Response({'status': 'view incremented'}, status=status.HTTP_200_OK)
        except ProductsEngine.DoesNotExist:
            return Response({'error': 'Product not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            print(f"❌ [increment_views] Error: {e}")
            return Response(
                {'error': f'Failed to increment views: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['post'])
    def rate(self, request, pk=None):
        try:
            product = self.get_object()
            rating = request.data.get('rating')
            
            # 🔥 1. Thibitisha kama rating imetumwa na ni nambari sahihi
            if rating is None:
                return Response(
                    {'error': 'Rating is required.'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            try:
                rating_float = float(rating)
            except (ValueError, TypeError):
                return Response(
                    {'error': 'Rating must be a valid number.'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # 🔥 2. Hakikisha rating iko kati ya 1 na 5 (kwa kawaida)
            if rating_float < 0 or rating_float > 5:
                return Response(
                    {'error': 'Rating must be between 0 and 5.'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 🔥 3. Hesabu average rating kwa usalama
            current_total = product.total_reviews or 0
            current_avg = float(product.average_rating or 0)
            
            new_total = current_total + 1
            new_avg = ((current_avg * current_total) + rating_float) / new_total
            
            product.total_reviews = new_total
            product.average_rating = new_avg
            product.save()
            
            return Response(
                {'status': 'rated', 'new_average': new_avg}, 
                status=status.HTTP_200_OK
            )

        except ProductsEngine.DoesNotExist:
            return Response({'error': 'Product not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            print(f"❌ [rate] Error: {e}")
            return Response(
                {'error': f'Failed to rate product: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
class AdvertisementViewSet(viewsets.ModelViewSet):
    queryset = Advertisement.objects.all()
    serializer_class = AdvertisementSerializer
    
    permission_classes = [IsAuthenticatedOrReadOnly]
    authentication_classes = [JWTAuthentication]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['store_id', 'status', 'ad_type']

    def perform_create(self, serializer):
        print("🔍 [DEBUG] Saving advertisement...")
        print(f"  User: {self.request.user}")
        
        try:
            from products.models import Profile
            profile, created = Profile.objects.get_or_create(
                user=self.request.user,
                defaults={
                    'full_name': self.request.user.username or self.request.user.email,
                    'role': 'buyer'
                }
            )
            
            serializer.save(user=profile)
            print(f"✅ [DEBUG] Saved successfully! Profile: {profile.id}")
        except Exception as e:
            print(f"❌ [DEBUG] Error: {e}")
            raise e

    def get_queryset(self):
        user = self.request.user
        
        # 1. kama ni mgeni au Admin -> Waone matangazo yote 
        if user.is_anonymous or user.is_staff or user.is_superuser:
            queryset = Advertisement.objects.all()

        # 2. kama ni supplier -> Waone matangazo yao wenyewe tu
        elif user.is_authenticated and hasattr(user, 'profile') and user.profile.role == 'supplier':
            queryset = Advertisement.objects.filter(user=user.profile)

        # 3. kama ni Buyer (Mnunuzi) -> Waone matangazo YOTE (Kama mgeni)
        else:
        
            queryset = Advertisement.objects.all()

        # 🔥 2. ONGEZA HAPA: Chuja kwa category_id (kama Frontend imetuma)
        category_id = self.request.query_params.get('category_id')
        if category_id and category_id != 'all':
            queryset = queryset.filter(store__category_id=category_id)

        # 🔥 3. Chuja kwa status (kama Frontend imetuma)
        status_param = self.request.query_params.get('status')
        if status_param:
            queryset = queryset.filter(status=status_param)

        return queryset

class StoreEngineViewSet(viewsets.ModelViewSet):
    queryset = StoreEngine.objects.select_related(
        'owner__user', 'category'
    ).all()
    serializer_class = StoreEngineSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    authentication_classes = [JWTAuthentication]

    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['owner', 'status', 'verification_status', 'category_id', 'is_verified']
    ordering_fields = ['created_at', 'store_name']
    pagination_class = LimitOffsetPagination

    lookup_field = 'id'

    def perform_create(self, serializer):
        profile = getattr(self.request.user, 'profile', None)
        if profile is None:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({
                'detail': 'Mtumiaji hana profile. Tafadhali tengeneza profile kwanza.'
            })
        serializer.save(owner=profile)

    def get_queryset(self):
        user = self.request.user
        
        # 🔥 KAGUA KAMA OMB LILITOKA KWENYE UKURASA WA UMMA (ProductDetails)
        is_public_view = self.request.query_params.get('public_view') == 'true'

        # 1. Admin — anaona maduka yote
        if user.is_authenticated and (user.is_staff or user.is_superuser):
            queryset = StoreEngine.objects.select_related('owner__user', 'category').all().order_by('-created_at')
        
        # 2. Mtumiaji aliyeingia au Mgeni
        else:
            # 🔥 Kama ni ombi la umma (Buyer au Mgeni anatafuta duka la bidhaa), ruhusu kuona maduka yote
            if is_public_view:
                queryset = StoreEngine.objects.select_related('owner__user', 'category').all()
            
            # 🔥 Kama ni Supplier (Dashboard) lakini hajaleta public_view, mpe maduka yake TU
            elif user.is_authenticated and getattr(user, 'profile', None) and user.profile.role == 'supplier':
                queryset = StoreEngine.objects.select_related('owner__user', 'category').filter(owner__user=user)
            
            # Kama ni Buyer lakini hajaleta public_view, mpe maduka yote (kama fallback ya usalama)
            elif user.is_authenticated:
                queryset = StoreEngine.objects.select_related('owner__user', 'category').all()
                
            # Mgeni asiyetumia public_view haoni kitu
            else:
                return StoreEngine.objects.none()

        # Filter ya search (kama ipo)
        search_query = self.request.query_params.get('search', None)
        if search_query:
            queryset = queryset.filter(store_name__icontains=search_query)

        return queryset
    
class ProductMediaViewSet(viewsets.ModelViewSet):
    queryset = ProductMedia.objects.all()
    serializer_class = ProductMediaSerializer
    permission_classes = [AllowAny] 

    def get_queryset(self):
        queryset = super().get_queryset()
        product_id = self.request.query_params.get('product_id')
        if product_id:
            # Futa hyphens kama ni UUID string (kwa usalama)
            clean_id = str(product_id).replace('-', '')
            queryset = queryset.filter(product=clean_id)
        return queryset

    def perform_create(self, serializer):
        serializer.save()

class MessageViewSet(viewsets.ModelViewSet):
    queryset = Message.objects.all()
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    parser_classes = [MultiPartParser, FormParser] 

    def get_queryset(self):
        queryset = super().get_queryset()
        
        # 🔥 Pata mtumiaji aliyeingia kutoka JWT Token
        if not self.request.user.is_authenticated:
            return Message.objects.none()
        
        try:
            current_user_profile = self.request.user.profile
        except Profile.DoesNotExist:
            return Message.objects.none()
        
        current_user_id = current_user_profile.id
        partner_id = self.request.query_params.get('partner_id')
        is_read = self.request.query_params.get('is_read') # 🔥 Ongeza hii
        
        # 🔥 Kama tuna partner_id, chuja messages kati ya current_user na partner
        if partner_id:
            from django.db.models import Q
            queryset = queryset.filter(
                Q(sender_id=current_user_id, receiver_id=partner_id) |
                Q(sender_id=partner_id, receiver_id=current_user_id)
            )
        else:
            # Kama hakuna partner_id, onyesha messages zote za current_user
            from django.db.models import Q
            queryset = queryset.filter(
                Q(sender_id=current_user_id) | Q(receiver_id=current_user_id)
            )
        
        # 🔥 MUHIMU: Kama is_read=false, chuja messages ambazo HAZIJASOMWA NA WEWE
        # (yaani, wewe ndiye receiver, sio sender)
        if is_read == 'false':
            queryset = queryset.filter(
                receiver_id=current_user_id,  # Wewe ndiye mpokeaji
                is_read=False                 # Haijasomwa
            )
        
        # 🔥 Mpangilio sahihi (Zamani kwanza)
        return queryset.order_by('created_at')

    def perform_create(self, serializer):
        sender_id = self.request.data.get('sender')
        receiver_id = self.request.data.get('receiver')
        content = self.request.data.get('content', '')
        image_file = self.request.FILES.get('image')
        
        # 🔥 Angalia kama data zote zipo (Maandishi AU Picha)
        if not content and not image_file:
            return Response(
                {'detail': 'Unahitaji kuandika ujumbe au kupakia picha.'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        # 🔥 Thibitisha kama sender na receiver ni UUID sahihi
        import uuid
        try:
            uuid.UUID(str(sender_id))
            uuid.UUID(str(receiver_id))
        except ValueError:
            return Response(
                {'detail': 'sender na receiver lazima ziwe UUID sahihi.'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # 🔥 PAKIA PICHA KWA CLOUDINARY (Kama ipo)
        image_url = None
        if image_file:
            try:
                upload_result = cloudinary.uploader.upload(image_file, folder="chat_images")
                image_url = upload_result['secure_url']
                print(f"✅ [Cloudinary] Chat image uploaded: {image_url}")
            except Exception as e:
                return Response(
                    {'detail': f'Imeshindikana kupakia picha: {str(e)}'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        # 🔥 Hifadhi message 
        try:
            from django.utils import timezone
            
            message = serializer.save(
                sender_id=sender_id,
                receiver_id=receiver_id,
                content=content,
                image=image_url,
                created_at=timezone.now()
            )
            return Response(
                MessageSerializer(message).data,
                status=status.HTTP_201_CREATED
            )
        except Exception as e:
            print(f"❌ [ERROR] Failed to save message: {e}")
            return Response(
                {'detail': f'Failed to save message: {str(e)}'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        
# ==========================================
# 2. 🔥 VIEWS ZA SHIPPING, BRAND, NA LEAD
# ==========================================
class ShippingMethodViewSet(viewsets.ModelViewSet):
    queryset = ShippingMethod.objects.all()
    serializer_class = ShippingMethodSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        store_id = self.request.query_params.get('store_id')
        if store_id:
            return self.queryset.filter(store_id=store_id)
        return self.queryset

class BrandViewSet(viewsets.ModelViewSet):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    permission_classes = [AllowAny]

class LeadViewSet(viewsets.ModelViewSet):
    queryset = Lead.objects.all()  # 🔥 ONGEZA HII MSTARI
    serializer_class = LeadSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        store_id = self.request.query_params.get('store_id')

        # 1. Kama ni Admin au Superuser, anaona kila kitu
        if user.is_staff or user.is_superuser:
            if store_id:
                return Lead.objects.filter(store_id=store_id).order_by('-created_at')
            return Lead.objects.all().order_by('-created_at')

        # 2. Kama ni Seller (Supplier), anaona leads za maduka yake tu
        try:
            profile = user.profile
            if profile.role == 'supplier':
                # Pata maduka yote ya seller huyu
                my_stores = StoreEngine.objects.filter(owner=profile).values_list('id', flat=True)
                
                # Kama ameomba store_id maalum, hakikisha ni yake
                if store_id:
                    if str(store_id) in [str(s) for s in my_stores]:
                        return Lead.objects.filter(store_id=store_id).order_by('-created_at')
                    else:
                        return Lead.objects.none() # Hana ruhusa kuona store hii
                
                # Kama hajatuma store_id, mpe leads za maduka yake yote
                return Lead.objects.filter(store_id__in=my_stores).order_by('-created_at')
            else:
                # Kama ni Buyer, hana ruhusa kuona leads za wauzaji
                return Lead.objects.none()
                
        except Profile.DoesNotExist:
            return Lead.objects.none()
        
# ==========================================
# 3. VIEWS ZA REGISTRATION NA PROFILE
# ==========================================
class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        password = request.data.get('password')
        full_name = request.data.get('full_name')

        if not email or not password:
            return Response({'error': 'Email na Password zinahitajika'}, status=400)

        if User.objects.filter(email=email).exists():
            return Response({'email': ['Barua pepe hii tayari imesajiliwa.']}, status=400)

        from rest_framework_simplejwt.tokens import RefreshToken
        from products.models import Profile
        
        user = User.objects.create_user(username=email, email=email, password=password)
        Profile.objects.create(user=user, full_name=full_name, role='buyer')

        refresh = RefreshToken.for_user(user)
        return Response({
            'refresh': str(refresh),
            'access': str(refresh.access_token)
        }, status=201)

class ProfileView(APIView):
    permission_classes = [IsAuthenticated]
    
    # 🔥 MUHIMU SANA: Hii inaruhusu Backend kupokea Picha (FormData)!
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request):
        from products.models import Profile
        
        try:
            profile = request.user.profile
        except Profile.DoesNotExist:
            profile = Profile.objects.create(
                user=request.user,
                full_name=request.user.username or request.user.email,
                role='buyer'
            )
        
        serializer = ProfileSerializer(profile)
        return Response(serializer.data)

    # 🔥 ONGEZA HII: Inasasisha Profile kupitia PATCH (Edit Profile)
    def patch(self, request, *args, **kwargs):
        try:
            profile = request.user.profile
        except Profile.DoesNotExist:
            return Response({'detail': 'Profile not found.'}, status=404)

        # 🔥 Tumia serializer mpya (ambayo ina avatar_file)
        serializer = ProfileSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()  # 🔥 Hii itaenda kwenye 'update' method ya Serializer yako!
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # ==========================================
    # 4. 🔥 VIEWS ZA MIPANGILIO (ZIWE NJE YA ProfileView!)
    # ==========================================
class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        old = request.data.get('old_password')
        new = request.data.get('new_password')
        
        if not user.check_password(old):
            return Response({'error': 'Password ya sasa si sahihi'}, status=400)
        
        user.set_password(new)
        user.save()
        update_session_auth_hash(request, user)
        return Response({'status': 'password_updated'}, status=200)

class DeleteAccountView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request):
        user = request.user
        user.delete()
        return Response({'status': 'account_deleted'}, status=200)

class ChangeEmailView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        new_email = request.data.get('new_email')
        if not new_email:
            return Response({'error': 'Tafadhali weka email mpya'}, status=400)
        
        user = request.user
        user.email = new_email
        user.save()
        return Response({'status': 'email_updated'}, status=200)

class PasswordResetView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({'error': 'Tafadhali weka email'}, status=400)
        
        from django.core.mail import send_mail
        # Hapa unatuma email ya reset (Logic inategemea mfumo wako)
        # Mfano rahisi:
        # send_mail('Reset Password', 'Link yako...', 'from@example.com', [email])
        
        return Response({'status': 'reset_link_sent'}, status=200)
    


    # ==========================================
# 4. 🔥 VIEWS ZA MIPANGILIO
# ==========================================
class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        old = request.data.get('old_password')
        new = request.data.get('new_password')
        
        if not user.check_password(old):
            return Response({'error': 'Password ya sasa si sahihi'}, status=400)
        
        user.set_password(new)
        user.save()
        update_session_auth_hash(request, user)
        return Response({'status': 'password_updated'}, status=200)

class DeleteAccountView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request):
        user = request.user
        user.delete()
        return Response({'status': 'account_deleted'}, status=200)

class ChangeEmailView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        new_email = request.data.get('new_email')
        if not new_email:
            return Response({'error': 'Tafadhali weka email mpya'}, status=400)
        
        user = request.user
        user.email = new_email
        user.save()
        return Response({'status': 'email_updated'}, status=200)

class PasswordResetView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({'error': 'Tafadhali weka email'}, status=400)
        
        # Hapa unatuma email ya reset (Logic inategemea mfumo wako)
        return Response({'status': 'reset_link_sent'}, status=200)

# ==========================================
# 5. 🔥 PASSWORD RESET REQUEST & VERIFY VIEWS (MPYA)
# ==========================================
class PasswordResetRequestView(APIView):
    """
    Endpoint ya kutuma OTP kwa email ili kubadili password
    POST: /api/password-reset/request/
    """
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        
        if not email:
            return Response(
                {'detail': 'Email is required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            # Kwa usalama, tusimwambie mtumiaji kama email ipo au la
            return Response(
                {'detail': 'If this email exists, an OTP has been sent'}, 
                status=status.HTTP_200_OK
            )
        
        # Generate OTP (6-digit)
        otp = ''.join([str(random.randint(0, 9)) for _ in range(6)])
        
        # Save OTP kwenye database
        OTPModel.objects.create(
            email=email,
            otp=otp,
            created_at=timezone.now()
        )
        
        # Tuma OTP kwa email
        try:
            send_mail(
                subject='Password Reset OTP',
                message=f'Your OTP for password reset is: {otp}\n\nThis OTP will expire in 5 minutes.',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                fail_silently=False,
            )
        except Exception as e:
            return Response(
                {'detail': f'Failed to send email: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
        return Response(
            {'detail': 'OTP sent to your email successfully'}, 
            status=status.HTTP_200_OK
        )


class PasswordResetVerifyView(APIView):
    """
    Endpoint ya kuthibitisha OTP na kubadili password
    POST: /api/password-reset/verify/
    """
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        otp = request.data.get('otp')
        new_password = request.data.get('new_password')
        
        # Check required fields
        if not all([email, otp, new_password]):
            return Response(
                {'detail': 'Email, OTP, and new password are required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Verify OTP
        try:
            otp_record = OTPModel.objects.filter(
                email=email,
                otp=otp,
                is_used=False
            ).latest('created_at')
        except OTPModel.DoesNotExist:
            return Response(
                {'detail': 'Invalid OTP'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check if OTP is expired (5 minutes)
        if otp_record.is_expired():
            return Response(
                {'detail': 'OTP has expired. Please request a new one.'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check password strength
        if len(new_password) < 8:
            return Response(
                {'detail': 'Password must be at least 8 characters long'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Reset password
        try:
            user = User.objects.get(email=email)
            user.set_password(new_password)
            user.save()
            
            # Mark OTP as used
            otp_record.is_used = True
            otp_record.save()
            
            return Response(
                {'detail': 'Password reset successfully'}, 
                status=status.HTTP_200_OK
            )
        except User.DoesNotExist:
            return Response(
                {'detail': 'User not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )

class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.select_related(
        'customer__user'
    ).prefetch_related(
        'order_items__product'
    ).all()
    
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'store_id', 'customer']
    ordering_fields = ['created_at', 'grand_total', 'status', 'id']
    ordering = ['-id']
    pagination_class = LimitOffsetPagination

    def get_queryset(self):
        user = self.request.user
        
        if user.is_authenticated and (user.is_staff or user.is_superuser):
            return Order.objects.select_related('customer__user').all().order_by('-id')
        
        if user.is_authenticated:
            try:
                profile = user.profile
                if profile.role == 'supplier':
                    stores = StoreEngine.objects.filter(owner=profile)
                    store_ids = [str(store.id) for store in stores]
                    return Order.objects.select_related('customer__user').filter(store_id__in=store_ids).order_by('-id')
                else:
                    return Order.objects.select_related('customer__user').filter(customer=profile).order_by('-id')
            except Profile.DoesNotExist:
                return Order.objects.none()
        
        return Order.objects.none()

    # ==========================================
    # 🔥 PERFORM_CREATE NA COUPON LOGIC
    # ==========================================
    def perform_create(self, serializer):
        profile = self.request.user.profile
        coupon_code = self.request.data.get('coupon_code')

        # 1. Unda order kwanza
        order = serializer.save(customer=profile)

        # 2. Kama kuna coupon_code, itumie
        if coupon_code:
            try:
                coupon = Coupon.objects.get(
                    code=str(coupon_code).upper(),
                    user=profile,
                    is_used=False
                )

                # Hesabu punguzo
                if coupon.discount_type == 'percentage':
                    discount = float(order.grand_total) * float(coupon.discount_value) / 100
                else:
                    discount = float(coupon.discount_value)

                discount = min(discount, float(order.grand_total))

                # Hifadhi discount kwenye order (kama fields zipo)
                if hasattr(order, 'discount_amount'):
                    order.discount_amount = round(discount, 2)
                if hasattr(order, 'coupon_code'):
                    order.coupon_code = coupon.code

                order.grand_total = round(float(order.grand_total) - discount, 2)
                order.save()

                # 🔥 Mark coupon kama used
                coupon.is_used = True
                coupon.used_at = timezone.now()
                coupon.save(update_fields=['is_used', 'used_at'])

            except Coupon.DoesNotExist:
                pass

class OrderItemViewSet(viewsets.ModelViewSet):
    queryset = OrderItem.objects.all()
    serializer_class = OrderItemSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    
    # 🔥 ONGEZA HIZI FILTERS
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['order', 'product', 'variant']
    ordering_fields = ['id', 'quantity', 'unit_price', 'subtotal']
    pagination_class = LimitOffsetPagination  # 🔥 Muhimu kwa data nyingi!

    def get_queryset(self):
        """
        Chuja order items kulingana na mtumiaji:
        - Admin: Anaona items ZOTE
        - Supplier: Anaona items za oda za store yake
        - Buyer: Anaona items za oda zake tu
        """
        user = self.request.user
        queryset = super().get_queryset()
        
        # 🔥 1. Admin — anaona KILA KITU
        if user.is_authenticated and (user.is_staff or user.is_superuser):
            pass  # Rudi na queryset yote
        
        # 🔥 2. Supplier — anaona items za oda za store yake
        elif user.is_authenticated:
            try:
                profile = user.profile
                if profile.role == 'supplier':
                    # Pata stores za supplier huyu
                    stores = StoreEngine.objects.filter(owner=profile)
                    store_ids = [str(store.id) for store in stores]
                    # Chuja items kwa kutumia order__store_id
                    queryset = queryset.filter(order__store_id__in=store_ids)
                else:
                    # Buyer — anaona items za oda zake tu
                    queryset = queryset.filter(order__customer=profile)
            except Profile.DoesNotExist:
                return OrderItem.objects.none()
        else:
            return OrderItem.objects.none()
        
        # 🔥 3. Filter kwa order_id (kama frontend inatuma)
        order_id = self.request.query_params.get('order_id')
        if order_id:
            queryset = queryset.filter(order_id=order_id)
        
        # 🔥 4. Filter kwa product_id (kama frontend inatuma)
        product_id = self.request.query_params.get('product_id')
        if product_id:
            queryset = queryset.filter(product_id=product_id)
        
        # 🔥 5. Order by id (ili items zionekane kwa mpangilio)
        return queryset.order_by('id')

# ==========================================
# 🔥 ALL STORES VIEW - Kwa AllStores.jsx
# ==========================================
class AllStoresView(APIView):
    """
    GET /api/stores/all/
    GET /api/stores/all/?category_id=xxx
    """
    permission_classes = [AllowAny]
    
    def get(self, request):
        try:
            # 1. Pata category_id kutoka query params
            category_id = request.query_params.get('category_id')
            print(f"🔍 [DEBUG] AllStoresView called with category_id: {category_id}")
            
            # 2. Build query - stores zote active (status='active')
            query = StoreEngine.objects.filter(status='active')
            
            # 3. Filter kwa category ikiwa ipo
            category_name = None
            if category_id:
                try:
                    query = query.filter(category_id=category_id)
                    category = Category.objects.get(id=category_id)
                    category_name = category.name
                    print(f"✅ [DEBUG] Filtering by category: {category_name} (ID: {category_id})")
                except Category.DoesNotExist:
                    print(f"⚠️ [DEBUG] Category with ID {category_id} not found")
                    category_name = None
                except Exception as e:
                    print(f"❌ [ERROR] Category filter failed: {e}")
            
            # 4. Order by created_at (newest first)
            stores = query.order_by('-created_at')
            print(f"📊 [DEBUG] Found {stores.count()} stores")
            
            # 5. Serialize data
            serializer = StoreEngineSerializer(stores, many=True, context={'request': request})
            
            # 6. Return response - Format inayotarajiwa na AllStores.jsx
            return Response({
                'status': 'success',
                'data': {
                    'stores': serializer.data,
                    'total': stores.count(),
                    'category_name': category_name,
                    'selected_category_id': category_id
                }
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            print(f"❌ [ERROR] AllStoresView failed: {e}")
            return Response({
                'status': 'error',
                'message': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class SellerOTPRequestView(APIView):
    """
    Endpoint ya kutuma OTP kwa email ili kuthibitisha akaunti ya supplier
    POST: /api/seller/otp/request/
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        email = user.email

        print(f"🔍 [SellerOTPRequest] Request received for user: {user.id} ({email})")

        # 1. Pata au unda Profile kwa usalama (kuzuia 500 Error)
        profile, created = Profile.objects.get_or_create(user=user)
        if created:
            print(f"✅ [SellerOTPRequest] Profile iliundwa kwa user: {user.id}")

        # 2. Kama ameverify, usitume OTP tena
        if profile.is_otp_verified:
            print(f"⚠️ [SellerOTPRequest] User {user.id} tayari ameverify.")
            return Response({'detail': 'Akaunti yako tayari imethibitishwa.'}, status=400)

        # 3. Generate OTP (6-digit)
        otp = ''.join([str(random.randint(0, 9)) for _ in range(6)])
        print(f"✅ [SellerOTPRequest] OTP imetengenezwa: {otp}")

        # 4. Hifadhi kwenye OTPModel
        OTPModel.objects.create(
            email=email,
            otp=otp,
            created_at=timezone.now()
        )
        print(f"✅ [SellerOTPRequest] OTP imehifadhiwa kwenye database.")

        # 5. Tuma kwa email kwa kutumia SendGrid HTTP API (bandari 443)
        try:
            import os
            import requests

            api_key = os.getenv('SENDGRID_API_KEY')
            if not api_key:
                raise Exception("SENDGRID_API_KEY haipo kwenye environment variables")

            response = requests.post(
                "https://api.sendgrid.com/v3/mail/send",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "personalizations": [
                        {"to": [{"email": email}]}
                    ],
                    "from": {"email": settings.DEFAULT_FROM_EMAIL},
                    "subject": "Seller Verification OTP",
                    "content": [
                        {
                            "type": "text/plain",
                            "value": f"Your OTP to verify your Seller account is: {otp}\n\nThis OTP will expire in 5 minutes."
                        }
                    ],
                },
                timeout=10,
            )

            if response.status_code not in [200, 201, 202]:
                raise Exception(f"SendGrid error: {response.status_code} - {response.text}")

            print(f"✅ [SellerOTPRequest] Email imetumwa kwa {email} na OTP: {otp}")
            return Response({'detail': 'OTP sent to your email successfully'}, status=200)

        except Exception as e:
            print(f"❌ [SellerOTPRequest] Email failed: {e}")
            return Response({'detail': f'Failed to send email: {str(e)}'}, status=500)


class SellerOTPVerifyView(APIView):
    """
    Endpoint ya kuthibitisha OTP na kubadili is_otp_verified kuwa True
    POST: /api/seller/otp/verify/
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        otp = request.data.get('otp')
        email = user.email

        print(f"🔍 [SellerOTPVerify] Verify attempt for user: {user.id}, OTP: {otp}")

        # 1. Pata au unda Profile kwa usalama
        profile, created = Profile.objects.get_or_create(user=user)
        if created:
            print(f"✅ [SellerOTPVerify] Profile iliundwa kwa user: {user.id}")

        # 2. Kama ameverify, usirudie
        if profile.is_otp_verified:
            print(f"⚠️ [SellerOTPVerify] User {user.id} tayari ameverify.")
            return Response({'detail': 'Akaunti yako tayari imethibitishwa.'}, status=400)

        # 3. Verify OTP
        try:
            otp_record = OTPModel.objects.filter(
                email=email,
                otp=otp,
                is_used=False
            ).latest('created_at')
        except OTPModel.DoesNotExist:
            print(f"❌ [SellerOTPVerify] OTP si sahihi: {otp}")
            return Response({'detail': 'Invalid OTP'}, status=400)

        # 4. Check expiry (5 mins)
        if otp_record.is_expired():
            print(f"❌ [SellerOTPVerify] OTP imeisha muda: {otp}")
            return Response({'detail': 'OTP has expired. Please request a new one.'}, status=400)

        # 5. Mark user as verified and OTP as used
        profile.is_otp_verified = True
        profile.save()

        otp_record.is_used = True
        otp_record.save()

        print(f"✅ [SellerOTPVerify] User {user.id} amethibitishwa kikamilifu!")

        return Response({'detail': 'OTP verified successfully. You can now access the Seller Dashboard.'}, status=200)

class SupplierLogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        try:
            profile = Profile.objects.get(user=user)
            # 🔥 Weka OTP kuwa False (inamruhusu kuulizwa tena)
            profile.is_otp_verified = False
            profile.save()
            
            # Futa token (hiari)
            return Response({'detail': 'Logged out successfully. OTP will be required on next login.'}, status=200)
        except Profile.DoesNotExist:
            return Response({'detail': 'Profile not found.'}, status=400)

        

CLIENT_ID = "897025267638-ef196t913o7kt77dbgld9d7tmv01ftbp.apps.googleusercontent.com"

@method_decorator(csrf_exempt, name='dispatch')
class GoogleAuthView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        access_token = request.data.get('access_token')
        if not access_token:
            return Response({'error': 'access_token is required'}, status=400)

        try:
            from rest_framework_simplejwt.tokens import RefreshToken

            # 🔥 BADILISHA: Tumia userinfo endpoint badala ya verify_oauth2_token
            # Kwa sababu tunapokea access_token (sio id_token)
            userinfo_response = requests.get(
                'https://www.googleapis.com/oauth2/v3/userinfo',
                headers={'Authorization': f'Bearer {access_token}'},
                timeout=10
            )

            if userinfo_response.status_code != 200:
                print(f"❌ [GoogleAuth] Userinfo failed: {userinfo_response.status_code} - {userinfo_response.text}")
                return Response({'error': 'Invalid Google Token'}, status=400)

            idinfo = userinfo_response.json()
            email = idinfo.get('email')
            full_name = idinfo.get('name', '')

            if not email:
                return Response({'error': 'Email not provided by Google'}, status=400)

            print(f"✅ [GoogleAuth] Google user verified: {email}")

            # 2. Tafuta au unda User
            user, created = User.objects.get_or_create(
                username=email,
                defaults={'email': email}
            )

            # 3. Tafuta au unda Profile
            profile, profile_created = Profile.objects.get_or_create(
                user=user,
                defaults={
                    'full_name': full_name,
                    'role': 'buyer'  # Default tu kwa mtumiaji mpya
                }
            )

            # 🔥 Kama profile ilikuwa ipo (user wa zamani), sasisha jina kama halipo
            if not profile_created:
                if full_name and not profile.full_name:
                    profile.full_name = full_name
                    profile.save()

            user_role = profile.role
            print(f"✅ [GoogleAuth] User role: {user_role}")

            # 4. Tengeneza JWT Tokens
            refresh = RefreshToken.for_user(user)
            return Response({
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': {
                    'email': email,
                    'role': user_role,
                    'id': user.id,
                    'is_otp_verified': profile.is_otp_verified
                }
            }, status=200)

        except requests.RequestException as e:
            print(f"❌ [GoogleAuth] Network error: {e}")
            return Response({'error': f'Network error: {str(e)}'}, status=500)
        except Exception as e:
            print(f"❌ [GoogleAuth] Unexpected error: {e}")
            return Response({'error': f'Unexpected error: {str(e)}'}, status=500)
        

class ProductVariationViewSet(viewsets.ModelViewSet):
    queryset = ProductVariation.objects.all()
    serializer_class = ProductVariationSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    # 🔥 MUHIMU SANA: Hii inachuja variations kwa bidhaa moja!
    def get_queryset(self):
        queryset = super().get_queryset()
        
        # 1. Angalia kama Frontend imetuma product_id
        product_id = self.request.query_params.get('product_id')
        if product_id:
            # Safisha hyphens kama ni UUID string (kwa usalama)
            clean_id = str(product_id).replace('-', '')
            # 🔥 HAPA NDIYO SAHIHI: Tumia 'product__id' badala ya 'product_id'
            # Kwa sababu 'product' ni Foreign Key!
            queryset = queryset.filter(product__id=clean_id)
        
        # 2. Pia unaweza kuchuja kwa 'product' (kama API inatumia hili)
        product = self.request.query_params.get('product')
        if product:
            queryset = queryset.filter(product=product)
        
        # 3. Rudisha queryset iliyochujwa
        return queryset

    def perform_create(self, serializer):
        serializer.save()


class AdminStoreApprovalViewSet(viewsets.ModelViewSet):
    """
    Admin pekee ndiye anaweza kuona na kupitisha maduka.
    Endpoint: /api/admin/stores/?verification_status=pending
    """
    queryset = StoreEngine.objects.all()
    serializer_class = StoreEngineSerializer
    permission_classes = [IsAdminUser]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        queryset = super().get_queryset()
        
        status_filter = self.request.query_params.get('verification_status')
        if status_filter:
            queryset = queryset.filter(verification_status=status_filter)
            
        # 🔥 TUMIA 'products' BADALA YA 'productsengine'
        # Kwa kuwa Order ina store_id kama UUIDField (sio ForeignKey), 
        # tunahesabu kwa kutumia subquery au tuhesabu products kwa sasa.
        queryset = queryset.annotate(
            total_products=Count('products', distinct=True),
            # Kwa total_orders, kwa kuwa store_id ni UUIDField, tunaweza kuhesabu hivi:
            # (Hii itafanya kazi kama Order model ina store_id)
        ).order_by('-created_at')
        
        return queryset

    def perform_update(self, serializer):
        store = serializer.save()

        if store.verification_status == 'approved':
            
            store.is_verified = True
            store.save()

            profile = store.owner
            profile.role = 'supplier'
            profile.is_otp_verified = True
            profile.save()
            print(f"✅ Profile ya {profile.user.email} imewekwa kuwa supplier!")


def haversine_distance(lat1, lon1, lat2, lon2):
    # Radius ya dunia kwa km
    R = 6371
    dLat = math.radians(lat2 - lat1)
    dLon = math.radians(lon2 - lon1)
    a = (math.sin(dLat/2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dLon/2) ** 2)
    c = 2 * math.asin(math.sqrt(a))
    return R * c

class NearbyProductsView(APIView):
    def get(self, request):
        lat = request.query_params.get('lat')
        lng = request.query_params.get('lng')
        
        if not lat or not lng:
            return Response({"error": "lat na lng zinahitajika"}, status=400)
        
        try:
            user_lat = float(lat)
            user_lng = float(lng)
        except ValueError:
            return Response({"error": "lat/lng sio sahihi"}, status=400)
        
        # 1. select_related ni muhimu hapa
        products = ProductsEngine.objects.filter(
            is_approved=True,
            status='active',
            store_id__isnull=False
        ).select_related('store')[:200]
        
        product_list = []
        for product in products:
            store = product.store
            if store and store.latitude and store.longitude:
                distance = haversine_distance(
                    user_lat, user_lng,
                    float(store.latitude), float(store.longitude)
                )
                product_list.append((distance, product))
        
        product_list.sort(key=lambda x: x[0])
        
        # 2. Chukua bidhaa 20 za karibu
        top_20 = [item[1] for item in product_list[:20]]
        distances = [item[0] for item in product_list[:20]]

        # 3. SERIALIZE MARA MOJA TU (Hapa ndio kasi inakuja)
        serializer = ProductsEngineSerializer(top_20, many=True, context={'request': request})
        data = serializer.data
        
        # 4. Ongeza distance kwenye kila bidhaa
        for i, item in enumerate(data):
            item['distance_km'] = round(distances[i], 2)
        
        return Response(data, status=200)
class NearbyStoresView(APIView):
    def get(self, request):
        lat = request.query_params.get('lat')
        lng = request.query_params.get('lng')
        if not lat or not lng:
            return Response({"error": "lat na lng zinahitajika"}, status=400)
        try:
            user_lat = float(lat)
            user_lng = float(lng)
        except ValueError:
            return Response({"error": "lat/lng sio sahihi"}, status=400)

        # 1. Tumia select_related
        stores = StoreEngine.objects.filter(
            verification_status='approved',
            status='active'
        ).select_related('owner__user', 'category')

        store_list = []
        for store in stores:
            if store.latitude and store.longitude:
                distance = haversine_distance(user_lat, user_lng, float(store.latitude), float(store.longitude))
                store_list.append((distance, store))
        
        store_list.sort(key=lambda x: x[0])
        
        # 2. Chukua maduka 10 ya karibu
        top_10 = [item[1] for item in store_list[:10]]
        distances = [item[0] for item in store_list[:10]]

        # 3. SERIALIZE MARA MOJA
        serializer = StoreEngineSerializer(top_10, many=True, context={'request': request})
        data = serializer.data
        
        for i, item in enumerate(data):
            item['distance_km'] = round(distances[i], 2)

        return Response(data, status=200)


class TrackVisitView(APIView):
    """
    API ya kurekodi mtu anapoingia kwenye tovuti.
    """
    permission_classes = [AllowAny] # Mtu yeyote anaweza kurekodiwa
    
    def post(self, request):
        path = request.data.get('path', '/')
        query = request.data.get('query', '')
        
        # Pata IP address
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')

        # Hifadhi kwenye Database
        SiteVisit.objects.create(
            path=path,
            search_query=query,
            ip_address=ip,
            user_agent=request.META.get('HTTP_USER_AGENT', '')
        )
        
        return Response({"status": "success"}, status=status.HTTP_201_CREATED)


class AdminAnalyticsView(APIView):
    """
    API ya Admin kuona takwimu za wageni.
    """
    permission_classes = [AllowAny] # Kwa sasa tumeweka AllowAny kwa majaribio
    
    def get(self, request):
        today = timezone.now().date()
        
        # 1. Ziara za Leo
        visits_today = SiteVisit.objects.filter(timestamp__date=today).count()
        
        # 2. Jumla ya Ziara Zote
        total_visits = SiteVisit.objects.count()
        
        # 3. Idadi ya waliotafuta "Skyfall"
        skyfall_searches = SiteVisit.objects.filter(
            search_query__icontains='skyfall'
        ).count()

        # 4. Data ya Siku 7 za mwisho
        seven_days_ago = today - timedelta(days=7)
        daily_data = SiteVisit.objects.filter(timestamp__date__gte=seven_days_ago) \
            .annotate(date=TruncDate('timestamp')) \
            .values('date') \
            .annotate(count=Count('id')) \
            .order_by('date')

        # Badilisha date kuwa string kwa ajili ya React
        formatted_daily_data = [
            {"date": item['date'].strftime('%Y-%m-%d'), "count": item['count']} 
            for item in daily_data
        ]

        return Response({
            "visits_today": visits_today,
            "total_visits": total_visits,
            "skyfall_searches": skyfall_searches,
            "daily_visits": formatted_daily_data
        }, status=status.HTTP_200_OK)


class StoreStatusViewSet(viewsets.ModelViewSet):
    queryset = StoreStatus.objects.all()
    serializer_class = StoreStatusSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    authentication_classes = [JWTAuthentication]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        queryset = super().get_queryset()
        now = timezone.now()
        
        # 🔥 1. Futa zilizopitwa na wakati (Clean-up)
        expired_statuses = queryset.filter(expires_at__lt=now)
        if expired_statuses.exists():
            for status_obj in expired_statuses:
                if status_obj.media_url:
                    try:
                        # Chukua public_id kutoka kwenye URL
                        public_id = status_obj.media_url.split('/')[-2] + '/' + status_obj.media_url.split('/')[-1].split('.')[0]
                        cloudinary.uploader.destroy(public_id)
                        print(f"✅ [Cloudinary] Picha imefutwa: {public_id}")
                    except Exception as e:
                        print(f"❌ [Cloudinary] Imeshindwa kufuta picha: {e}")
                
                # Futa record kwenye database
                status_obj.delete()
            print(f"✅ [Cleanup] Status {expired_statuses.count()} zilizopitwa na wakati zimefutwa.")

        # 🔥 2. Filter kwa store_id (kama Frontend imetuma)
        store_id = self.request.query_params.get('store_id')
        if store_id:
            queryset = queryset.filter(store_id=store_id)
            
        # 🔥 3. Rudisha tu zilizo active na hazijapitwa na wakati
        queryset = queryset.filter(is_active=True, expires_at__gt=now)
        
        return queryset.order_by('-created_at')

    @action(detail=True, methods=['post'])
    def increment_view(self, request, pk=None):
        try:
            status_obj = self.get_object()
            status_obj.views_count += 1
            status_obj.save()
            return Response({'status': 'view incremented', 'views_count': status_obj.views_count})
        except StoreStatus.DoesNotExist:
            return Response({'error': 'Status not found'}, status=status.HTTP_404_NOT_FOUND)

# ==========================================
# 🔥 PRODUCT REVIEW VIEWSET (Kwa ajili ya Maoni)
# ==========================================
class ProductReviewViewSet(viewsets.ModelViewSet):
    queryset = ProductReview.objects.all()
    serializer_class = ProductReviewSerializer 
    permission_classes = [IsAuthenticatedOrReadOnly]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        queryset = super().get_queryset()
        product_id = self.request.query_params.get('product_id')
        
        if product_id:
            # Safisha UUID ikiwa na hyphens
            clean_id = str(product_id).replace('-', '')
            queryset = queryset.filter(product_id=clean_id)
            
        return queryset.order_by('-created_at')

    def perform_create(self, serializer):
        product_id = self.request.data.get('product')
        
        # 1. Hakikisha mtumiaji ameingia na ana profile
        if not self.request.user.is_authenticated:
            raise serializers.ValidationError({"detail": "Unahitaji kuingia kwanza."})
            
        try:
            profile = self.request.user.profile
        except Profile.DoesNotExist:
            profile = Profile.objects.create(
                user=self.request.user,
                full_name=self.request.user.username or self.request.user.email,
                role='buyer'
            )

        # 2. Cheki kama ameshanunua bidhaa hii (Verified Purchase)
        # 🔥 ONDOA 'from .models import OrderItem' HAPA
        # Tumia OrderItem iliyo-import juu ya file
        try:
            has_bought = OrderItem.objects.filter(
                order__customer=profile, # 🔥 Hakikisha 'customer' ni sahihi kwenye Order model yako
                product_id=product_id,
                order__status__in=['completed', 'delivered']
            ).exists()
        except Exception as e:
            print(f"⚠️ [Verified Purchase Error]: {e}")
            has_bought = False # Kama kuna kosa, usisitishe review

        # 3. Hifadhi review
        review = serializer.save(
            user=profile,
            is_verified_purchase=has_bought
        )

        # 4. Sasisha Rating ya Bidhaa (Product Rating)
        try:
            product = ProductsEngine.objects.get(id=product_id)
            reviews = ProductReview.objects.filter(product=product)
            
            total_reviews = reviews.count()
            avg_rating = sum([r.rating for r in reviews]) / total_reviews if total_reviews > 0 else 0
            
            product.total_reviews = total_reviews
            product.average_rating = round(avg_rating, 2)
            product.save(update_fields=['total_reviews', 'average_rating'])
        except ProductsEngine.DoesNotExist:
            pass


class NotificationViewSet(viewsets.ViewSet):
    """
    Endpoint ya notifications (kwa sasa inatumia Orders kama notifications)
    GET /api/notifications/?is_read=false
    """
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    
    def list(self, request):
        user = request.user
        
        # Kama mtumiaji hana profile, rudisha tupu
        if not hasattr(user, 'profile'):
            return Response({'count': 0, 'notifications': []})
        
        profile = user.profile
        
        # Kama ni supplier, onyesha orders mpya za duka lake
        if profile.role == 'supplier':
            stores = StoreEngine.objects.filter(owner=profile)
            store_ids = [str(store.id) for store in stores]
            
            queryset = Order.objects.filter(
                store_id__in=store_ids,
                status='pending'  # Orders mpya ambazo hazijashughulikiwa
            ).order_by('-created_at')
        else:
            # Kama ni buyer, onyesha orders zake mpya
            queryset = Order.objects.filter(
                customer=profile,
                status__in=['pending', 'received']  # Orders ambazo zinasubiri
            ).order_by('-created_at')
        
        # Kama is_read=false, rudisha idadi tu
        is_read = request.query_params.get('is_read')
        if is_read == 'false':
            return Response({
                'count': queryset.count(),
                'notifications': [
                    {
                        'id': str(order.id),
                        'order_number': order.order_number,
                        'status': order.status,
                        'created_at': order.created_at,
                    }
                    for order in queryset[:10]
                ]
            })
        
        # Kama is_read=true au haipo, rudisha zote
        return Response({
            'count': queryset.count(),
            'notifications': [
                {
                    'id': str(order.id),
                    'order_number': order.order_number,
                    'status': order.status,
                    'created_at': order.created_at,
                }
                for order in queryset
            ]
        })

class AgentViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Agent.objects.filter(is_verified=True, status='active')\
        .select_related('profile', 'category')\
        .prefetch_related('testimonials__store', 'reviews__user')  # 🔥 ONGEZA reviews__user
    serializer_class = AgentSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        qs = super().get_queryset()
        location = self.request.query_params.get('location')
        category = self.request.query_params.get('category')
        search = self.request.query_params.get('search')

        if location:
            qs = qs.filter(location__icontains=location)
        if category:
            qs = qs.filter(category_id=category)
        if search:
            qs = qs.filter(profile__full_name__icontains=search) | qs.filter(specialization__icontains=search)
        return qs

    # 🔥 ONGEZA HII: POST /agents/<id>/reviews/
    @action(detail=True, methods=['post'], url_path='reviews', permission_classes=[IsAuthenticated])
    def add_review(self, request, pk=None):
        agent = self.get_object()
        serializer = AgentReviewSerializer(data=request.data)
        if serializer.is_valid():
            user_profile = request.user.profile
            # Zuia kurate mara mbili
            if AgentReview.objects.filter(agent=agent, user=user_profile).exists():
                return Response(
                    {"detail": "Umesharate winga huyu. Unaweza kubadilisha maoni yako."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            serializer.save(agent=agent, user=user_profile)
            # Sasisha rating ya agent (average)
            avg = agent.reviews.aggregate(avg=Avg('rating'))['avg'] or agent.rating
            agent.rating = round(avg, 2)
            agent.save(update_fields=['rating'])
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    


# ==========================================
# 🔥 UPLOAD ID IMAGE (NIDA/VOTER)
# ==========================================
class UploadIdImageView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'detail': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            result = cloudinary.uploader.upload(
                file,
                folder="agent_id_images",
                resource_type="image",
                timeout=60
            )
            return Response({'url': result['secure_url']}, status=status.HTTP_200_OK)
        except Exception as e:
            print(f"❌ [UploadIdImage] Error: {e}")
            return Response({'detail': f'Upload failed: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ==========================================
# 🔥 UPLOAD SELFIE
# ==========================================
class UploadSelfieView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'detail': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            result = cloudinary.uploader.upload(
                file,
                folder="agent_selfies",
                resource_type="image",
                timeout=60
            )
            return Response({'url': result['secure_url']}, status=status.HTTP_200_OK)
        except Exception as e:
            print(f"❌ [UploadSelfie] Error: {e}")
            return Response({'detail': f'Upload failed: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
# ==========================================
# 🔥 STORE AGENT REQUESTS VIEWSET
# ==========================================
class StoreAgentRequestViewSet(viewsets.ModelViewSet):
    queryset = StoreAgentRequest.objects.all().select_related(
        'store', 'agent__profile', 'category'
    )
    serializer_class = StoreAgentRequestSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return StoreAgentRequest.objects.none()
        try:
            profile = user.profile
        except Profile.DoesNotExist:
            return StoreAgentRequest.objects.none()

        if profile.role in ['admin', 'super_admin'] or user.is_staff:
            return StoreAgentRequest.objects.all().order_by('-created_at')

        if profile.role == 'agent' and hasattr(profile, 'agent_profile'):
            return StoreAgentRequest.objects.filter(
                agent=profile.agent_profile
            ).order_by('-created_at')

        if profile.role == 'supplier':
            return StoreAgentRequest.objects.filter(
                store__owner=profile
            ).order_by('-created_at')

        return StoreAgentRequest.objects.none()

    def create(self, request, *args, **kwargs):
        user = request.user
        try:
            profile = user.profile
        except Profile.DoesNotExist:
            return Response(
                {'detail': 'Profile haipo.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        data = request.data
        store_id = data.get('store')
        if not store_id:
            return Response(
                {'detail': 'store_id inahitajika.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 1. Pata au unda Agent kwa profile hii
        agent, created = Agent.objects.get_or_create(
            profile=profile,
            defaults={
                'location': data.get('location', ''),
                'specialization': data.get('specialization', ''),
                'status': 'pending',
                'is_verified': False,
                'phone': data.get('phone', ''),
                'physical_address': data.get('physical_address', ''),
                'id_type': data.get('id_type', ''),
                'id_number': data.get('id_number', ''),
                'id_image_url': data.get('id_image_url', ''),
                'selfie_url': data.get('selfie_url', ''),
                'application_status': 'submitted',
                'applied_at': timezone.now(),
            }
        )

        if not created:
            agent.location = data.get('location', agent.location)
            agent.specialization = data.get('specialization', agent.specialization)
            agent.phone = data.get('phone', agent.phone)
            agent.physical_address = data.get('physical_address', agent.physical_address)
            agent.id_type = data.get('id_type', agent.id_type)
            agent.id_number = data.get('id_number', agent.id_number)

            if data.get('id_image_url'):
                agent.id_image_url = data.get('id_image_url')
            if data.get('selfie_url'):
                agent.selfie_url = data.get('selfie_url')

            if data.get('category_id'):
                try:
                    agent.category = Category.objects.get(id=data.get('category_id'))
                except Category.DoesNotExist:
                    pass

            agent.application_status = 'submitted'
            agent.applied_at = timezone.now()
            agent.save()

        # 2. Zuia duplicate
        if StoreAgentRequest.objects.filter(
            store_id=store_id, agent=agent
        ).exists():
            return Response(
                {'detail': 'Umeshatuma ombi kwa duka hili.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 3. Unda StoreAgentRequest
        store_request = StoreAgentRequest.objects.create(
            store_id=store_id,
            agent=agent,
            status='pending',
            message=data.get('message', ''),
            phone=data.get('phone', ''),
            physical_address=data.get('physical_address', ''),
            id_type=data.get('id_type', ''),
            id_number=data.get('id_number', ''),
            id_image_url=data.get('id_image_url', ''),
            selfie_url=data.get('selfie_url', ''),
            specialization=data.get('specialization', ''),
            experience_years=data.get('experience_years', 0) or 0,
            category_id=data.get('category_id') or None,
            service_type=data.get('service_type', ''),
        )

        serializer = StoreAgentRequestSerializer(store_request)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    # ==========================================
    # ✅ APPROVE WINGA
    # ==========================================
    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        store_request = self.get_object()

        if store_request.status != 'pending':
            return Response(
                {'detail': f"Ombi hili tayari limekataliwa au limekubaliwa ({store_request.status})."},
                status=status.HTTP_400_BAD_REQUEST
            )

        store_request.status = 'approved'
        store_request.responded_at = timezone.now()
        store_request.save()

        agent = store_request.agent

        agent.verified_stores = StoreAgentRequest.objects.filter(
            agent=agent, status='approved'
        ).count()

        agent.is_verified = True
        agent.status = 'active'
        agent.application_status = 'approved'
        agent.save(update_fields=[
            'verified_stores', 'is_verified', 'status', 'application_status'
        ])

        profile = agent.profile
        if profile.role != 'agent':
            profile.role = 'agent'
            profile.save(update_fields=['role'])

        return Response(
            {'detail': 'Ombi limekubaliwa. Mtumiaji sasa ni Winga.'},
            status=status.HTTP_200_OK
        )

    # ==========================================
    # ❌ REJECT WINGA
    # ==========================================
    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        store_request = self.get_object()

        if store_request.status != 'pending':
            return Response(
                {'detail': f"Ombi hili tayari limekataliwa au limekubaliwa ({store_request.status})."},
                status=status.HTTP_400_BAD_REQUEST
            )

        store_request.status = 'rejected'
        store_request.responded_at = timezone.now()
        store_request.save()

        agent = store_request.agent

        approved_count = StoreAgentRequest.objects.filter(
            agent=agent, status='approved'
        ).count()

        if approved_count == 0:
            profile = agent.profile
            if profile.role == 'agent':
                profile.role = 'buyer'
                profile.save(update_fields=['role'])

            agent.is_verified = False
            agent.status = 'pending'
            agent.application_status = 'rejected'
            agent.save(update_fields=[
                'is_verified', 'status', 'application_status'
            ])

        return Response(
            {'detail': 'Ombi limekataliwa. Role haibadilishwi.'},
            status=status.HTTP_200_OK
        )

    # ==========================================
    # 🚫 REVOKE WINGA (Kumtoa kwa sababu)
    # ==========================================
    @action(detail=True, methods=['post'])
    def revoke(self, request, pk=None):
        store_request = self.get_object()

        # 🔒 Sababu inahitajika
        reason = (request.data.get('reason') or '').strip()
        if not reason:
            return Response(
                {'detail': 'Tafadhali toa sababu ya kumtoa Winga huyu.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 🔒 Ni lazima awe approved kwanza
        if store_request.status != 'approved':
            return Response(
                {'detail': f"Unaweza kumtoa Winga aliyeidhinishwa tu (sasa: {store_request.status})."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 1. Weka request kuwa revoked + hifadhi sababu
        store_request.status = 'revoked'
        store_request.responded_at = timezone.now()
        if hasattr(store_request, 'revoke_reason'):
            store_request.revoke_reason = reason
        # fallback: tumia message kama revoke_reason haipo
        else:
            store_request.message = f"[REVOKED] {reason}"
        store_request.save()

        # 2. Sasisha Agent
        agent = store_request.agent
        approved_count = StoreAgentRequest.objects.filter(
            agent=agent, status='approved'
        ).count()
        agent.verified_stores = approved_count
        agent.save(update_fields=['verified_stores'])

        # 3. Kama hana maduka mengine yaliyokubaliwa, rudisha role
        if approved_count == 0:
            profile = agent.profile
            if profile.role == 'agent':
                profile.role = 'buyer'
                profile.save(update_fields=['role'])

            agent.is_verified = False
            agent.status = 'pending'
            agent.save(update_fields=['is_verified', 'status'])

        return Response(
            {'detail': f'Winga ameondolewa kwenye duka lako. Sababu: {reason}'},
            status=status.HTTP_200_OK
        )
    


# ==========================================
# 🎟️ COUPON VIEWSET (My Coupons + Gift + Validate)
# ==========================================
class CouponViewSet(viewsets.ModelViewSet):
    queryset = Coupon.objects.all()
    serializer_class = CouponSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return Coupon.objects.none()
        try:
            profile = user.profile
        except Profile.DoesNotExist:
            return Coupon.objects.none()
        return Coupon.objects.filter(user=profile).order_by('-created_at')

    @action(detail=False, methods=['get'])
    def my(self, request):
        """GET /api/coupons/my/ — kuponi zote za mtumiaji"""
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['post'], url_path='claim-gift')
    def claim_gift(self, request):
        """POST /api/coupons/claim-gift/ — kumpa mtumiaji gift coupon (mara moja kwa siku)"""
        try:
            profile = request.user.profile
        except Profile.DoesNotExist:
            return Response(
                {'detail': 'Profile haipo.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        today = timezone.now().date()
        already = Coupon.objects.filter(
            user=profile,
            is_gift=True,
            created_at__date=today
        ).exists()
        if already:
            return Response(
                {'detail': 'Tayari umepata gift coupon leo. Rudi kesho!'},
                status=status.HTTP_400_BAD_REQUEST
            )

        import random as rnd
        import string
        code = 'GIFT' + ''.join(rnd.choices(string.ascii_uppercase + string.digits, k=6))

        coupon = Coupon.objects.create(
            user=profile,
            code=code,
            title='Gift Coupon',
            description='Punguzo la karibu kwa wanunuzi!',
            discount_type='percentage',
            discount_value=10,
            min_order_amount=0,
            is_gift=True,
            expires_at=timezone.now() + timedelta(days=7),
        )
        serializer = self.get_serializer(coupon)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    # ==========================================
    # 🔥 VALIDATE COUPON (Checkout)
    # ==========================================
    @action(detail=False, methods=['post'])
    def validate(self, request):
        """POST /api/coupons/validate/ — kuhesabu punguzo"""
        code = (request.data.get('code') or '').strip().upper()
        order_amount = float(request.data.get('order_amount') or 0)

        if not code:
            return Response({'detail': 'Weka code ya coupon.'}, status=400)

        try:
            profile = request.user.profile
        except Profile.DoesNotExist:
            return Response({'detail': 'Profile haipo.'}, status=400)

        try:
            coupon = Coupon.objects.get(code=code, user=profile)
        except Coupon.DoesNotExist:
            return Response({'detail': 'Coupon haipo au si yako.'}, status=404)

        if coupon.is_used:
            return Response({'detail': 'Coupon hii tayari imetumika.'}, status=400)

        if coupon.expires_at and coupon.expires_at < timezone.now():
            return Response({'detail': 'Coupon hii imeisha muda.'}, status=400)

        if order_amount < float(coupon.min_order_amount or 0):
            return Response(
                {'detail': f"Unahitaji kununua angalau TZS {coupon.min_order_amount}."},
                status=400
            )

        # 🔥 Hesabu punguzo
        if coupon.discount_type == 'percentage':
            discount = order_amount * float(coupon.discount_value) / 100
        else:
            discount = float(coupon.discount_value)

        discount = min(discount, order_amount)

        return Response({
            'id': str(coupon.id),
            'code': coupon.code,
            'discount_type': coupon.discount_type,
            'discount_value': float(coupon.discount_value),
            'discount_amount': round(discount, 2),
            'final_total': round(order_amount - discount, 2),
        })

# ==========================================
# ❤️ FAVORITE VIEWSET (My Favorites)
# ==========================================
class FavoriteViewSet(viewsets.ModelViewSet):
    queryset = Favorite.objects.all()
    serializer_class = FavoriteSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_queryset(self):
        try:
            profile = self.request.user.profile
        except Profile.DoesNotExist:
            return Favorite.objects.none()
        return Favorite.objects.filter(user=profile).order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user.profile)