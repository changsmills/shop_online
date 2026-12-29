from rest_framework import serializers
import os
import urllib.parse
from django.conf import settings  # 🔥 MUHIMU!
import cloudinary.uploader
import cloudinary.api
import cloudinary.exceptions

from products.models import (
    Category, OrderItem, SubCategory, ProductsEngine, LeafCategory, Advertisement,
    StoreEngine, ProductMedia, Message, Profile,
    ShippingMethod, Brand, Lead,
    ProductVariation ,
        Order,
        StoreStatus, ProductReview, Agent, AgentTestimonial, StoreAgentRequest,
          AgentReview,  Coupon, Favorite, 

)

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'

class SubCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = SubCategory
        fields = '__all__'

class ProductsEngineSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductsEngine
        fields = '__all__'
        read_only_fields = ['user', 'created_at']

class LeafCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = LeafCategory
        fields = '__all__'

class AdvertisementSerializer(serializers.ModelSerializer):
    # 🔥 Field ya kupokea file
    media_file = serializers.FileField(write_only=True, required=False)

    store_id = serializers.UUIDField(source='store.id', read_only=True, allow_null=True)
    # 🔥 MPYA: Inarudisha category_id ya store moja kwa moja
    store_category_id = serializers.SerializerMethodField()
    
    class Meta:
        model = Advertisement
        fields = '__all__'
        read_only_fields = ['user', 'created_at', 'updated_at', 'status']

    # 🔥 MPYA: Method ya kupata category_id kutoka kwenye store
    def get_store_category_id(self, obj):
        if obj.store and obj.store.category_id:
            return str(obj.store.category_id)
        return None

    def create(self, validated_data):
        # 🔥 Toa media_file
        media_file = validated_data.pop('media_file', None)
        
        # 🔥 Unda advertisement
        advertisement = Advertisement.objects.create(**validated_data)
        
        # 🔥 Ikiwa kuna file, pakia Cloudinary
        if media_file:
            try:
                result = cloudinary.uploader.upload(
                    media_file,
                    folder="advertisements",
                    timeout=60,
                    resource_type="auto"
                )
                advertisement.media_url = result['secure_url']
                advertisement.save(update_fields=['media_url'])
                print(f"✅ [Cloudinary] Upload successful! URL: {result['secure_url']}")
            except Exception as e:
                print(f"❌ [Cloudinary] Upload failed: {e}")
        
        return advertisement
    
class StoreEngineSerializer(serializers.ModelSerializer):
    sub_categories = serializers.SerializerMethodField()
    category_name = serializers.SerializerMethodField()

    class Meta:
        model = StoreEngine
        fields = '__all__'
        read_only_fields = ['owner']

    def get_sub_categories(self, obj):
        if not obj.sub_category_ids:
            return []
        sub_cats = SubCategory.objects.filter(id__in=obj.sub_category_ids)
        return SubCategorySerializer(sub_cats, many=True).data

    def get_category_name(self, obj):
        if not obj.category_id:
            return None
        try:
            cat = Category.objects.get(id=obj.category_id)
            return cat.name
        except Category.DoesNotExist:
            return None

    def create(self, validated_data):
        request = self.context.get('request')
        user = request.user
        try:
            profile = Profile.objects.get(user=user)
        except Profile.DoesNotExist:
            raise serializers.ValidationError({"owner": "Mtumiaji hana Profile. Tafadhali unda profile kwanza."})
        validated_data['owner'] = profile
        return super().create(validated_data)

class ProductMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductMedia
        fields = '__all__'

class ProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)
    
    # 🔥 1. MPYA: Hii inakubali Picha (File) kutoka Frontend!
    avatar_file = serializers.ImageField(write_only=True, required=False)

    class Meta:
        model = Profile
        # 🔥 2. MPYA: Tumeongeza 'username', 'bio', 'avatar_url' na 'avatar_file'
        fields = ['id', 'email', 'full_name', 'username', 'bio', 'role', 'is_otp_verified', 'user_id', 'avatar_url', 'avatar_file']
        
        # 🔥 3. MPYA: Usiruhusu mtumiaji kubadilisha id, email, role na avatar_url moja kwa moja (kwa sababu inapakiwa na backend)
        read_only_fields = ['id', 'email', 'role', 'is_otp_verified', 'user_id', 'avatar_url']

    # 🔥 4. MPYA: Hii method inachukua data, ikapokea picha inaipakia kwenye Cloudinary, kisha inahifadhi URL kwenye DB!
    def update(self, instance, validated_data):
        # Toa picha kutoka validated_data (kwa sababu si ya database moja kwa moja)
        avatar_file = validated_data.pop('avatar_file', None)
        
        # Sasisha maandishi
        instance.full_name = validated_data.get('full_name', instance.full_name)
        instance.username = validated_data.get('username', instance.username)
        instance.bio = validated_data.get('bio', instance.bio)
        
        # Kama kuna picha mpya, ipakie kwenye Cloudinary
        if avatar_file:
            try:
                result = cloudinary.uploader.upload(avatar_file, folder="profile_avatars")
                instance.avatar_url = result['secure_url']
                print(f"✅ [Cloudinary] Profile avatar uploaded: {result['secure_url']}")
            except Exception as e:
                print(f"❌ [Cloudinary] Profile avatar upload failed: {e}")
                raise serializers.ValidationError({"avatar_file": "Imeshindikana kupakia picha. Tafadhali jaribu tena."})
        
        instance.save()
        return instance

class ShippingMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingMethod
        fields = '__all__'

class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = '__all__'

class LeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lead
        fields = '__all__'

# ============================================================
# 🔥 PRODUCT VARIATION SERIALIZER (Imerekebishwa Sana!)
# ============================================================
class ProductVariationSerializer(serializers.ModelSerializer):
    # 🔥 1. Hii ndiyo itatumwa kwa Frontend (URL kamili ya Cloudinary)
    color_image_url = serializers.SerializerMethodField()
    
    # 🔥 2. Hii inakubali File kutoka Frontend na kuihifadhi kwenye Cloudinary
    color_image_file = serializers.ImageField(write_only=True, required=False)

    class Meta:
        model = ProductVariation
        fields = '__all__'
        read_only_fields = ['id', 'created_at']  # 🔥 Ondoa 'color_image' hapa!

    def get_color_image_url(self, obj):
        if not obj.color_image:
            return None

        CLOUD_NAME = settings.CLOUDINARY_STORAGE.get('CLOUD_NAME')
        if not CLOUD_NAME:
            CLOUD_NAME = os.getenv('CLOUDINARY_CLOUD_NAME')
        if not CLOUD_NAME:
            return None

        path = str(obj.color_image)
        safe_path = urllib.parse.quote(path, safe='/')
        return f"https://res.cloudinary.com/{CLOUD_NAME}/image/upload/{safe_path}"
    
    def create(self, validated_data):
        import traceback
        import cloudinary.uploader
        import cloudinary.api
        import cloudinary.exceptions

        print("🎨 [DEBUG] Creating ProductVariation...")

        # 🔥 1. Toa picha kutoka validated_data
        color_image_file = validated_data.pop('color_image_file', None)
        
        # 🔥 2. Check kama color_image_file ipo na sio tupu
        if color_image_file:
            print(f"  📸 [DEBUG] color_image_file received: {color_image_file.name}, size: {color_image_file.size} bytes")
            if color_image_file.size == 0:
                print("❌ [ERROR] color_image_file is empty (0 bytes)!")
                raise serializers.ValidationError({"color_image_file": "Faili la picha ni tupu (0 bytes)."})
            if color_image_file.size > 10 * 1024 * 1024:
                print("❌ [ERROR] color_image_file is too large (> 10MB)!")
                raise serializers.ValidationError({"color_image_file": "Faili la picha ni kubwa sana (> 10MB)."})
        else:
            print("  ℹ️ [INFO] Hakuna color_image_file, endelea bila picha.")

        # 🔥 3. Unda variation (bila picha kwanza) na catch errors za model
        print("  🔧 [DEBUG] Creating variation (without image)...")
        try:
            variation = super().create(validated_data)
            print(f"  ✅ [DEBUG] Variation created with ID: {variation.id}")
        except serializers.ValidationError as ve:
            print(f"❌ [VALIDATION ERROR] Validation failed before saving variation: {ve.detail}")
            print(traceback.format_exc())
            raise ve
        except Exception as e:
            print("❌ [CRITICAL ERROR] Failed to create ProductVariation! (Before upload)")
            print(traceback.format_exc())
            raise e

        # 🔥 4. Ikiwa picha ipo, ipakie Cloudinary na catch errors
        if color_image_file:
            print(f"  📸 [DEBUG] Uploading color_image for {variation.color_name}...")
            try:
                # 🔥 Upload kwenye Cloudinary
                result = cloudinary.uploader.upload(
                    color_image_file, 
                    folder="product_variations",
                    timeout=60  # 🔥 Ongeza timeout kwa mtandao mdogo
                )
                
                # 🔥 5. Hifadhi public_id kwenye field ya 'color_image' kwenye DB
                print(f"  ✅ [DEBUG] Upload successful! Public ID before save: {result['public_id']}")
                variation.color_image = result['public_id']
                variation.save(update_fields=['color_image'])
                
                print(f"  ✅ [DEBUG] Color Image uploaded and saved! Public ID: {result['public_id']}")
                print(f"  🔗 [DEBUG] Full Cloudinary URL: {result['secure_url']}")
                
            except cloudinary.exceptions.BadRequest as e:
                print(f"❌ [CLOUDINARY BAD REQUEST] Upload failed: {e}")
                print("  🔍 [DEBUG] Common reasons: Invalid file format, empty file, or unsupported image type.")
                print(traceback.format_exc())
                raise serializers.ValidationError({"color_image_file": f"Upload failed (Bad Request): {str(e)}"})
                
            except cloudinary.exceptions.Unauthorized as e:
                print(f"❌ [CLOUDINARY UNAUTHORIZED] Upload failed: {e}")
                print("  🔍 [DEBUG] Check CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in .env.")
                print(traceback.format_exc())
                raise serializers.ValidationError({"color_image_file": f"Cloudinary authentication failed: {str(e)}"})
                
            except cloudinary.exceptions.TimeoutError as e:
                print(f"❌ [CLOUDINARY TIMEOUT] Upload timed out: {e}")
                print("  🔍 [DEBUG] Network issue or Cloudinary server is slow.")
                print(traceback.format_exc())
                raise serializers.ValidationError({"color_image_file": f"Upload timed out. Please try again: {str(e)}"})
                
            except cloudinary.exceptions.Error as e:
                print(f"❌ [CLOUDINARY ERROR] Upload failed: {e}")
                print("  🔍 [DEBUG] Generic Cloudinary error. Check file or network.")
                print(traceback.format_exc())
                raise serializers.ValidationError({"color_image_file": f"Cloudinary error: {str(e)}"})
                
            except Exception as e:
                print(f"❌ [UNKNOWN ERROR] Unexpected error during upload: {e}")
                print("  🔍 [DEBUG] This could be a file handling or network issue.")
                print(traceback.format_exc())
                raise serializers.ValidationError({"color_image_file": f"Unexpected error: {str(e)}"})

        print("🏁 [DEBUG] ProductVariation creation finished.")
        return variation

 # ============================================================
 # 🔥 SERIALIZERS MPYA ZA ORDERS NA ORDER ITEMS
 # ============================================================

# api/serializers.py

class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = '__all__'

class OrderSerializer(serializers.ModelSerializer):
    # 🔥 1. Customer info (kutoka FK)
    customer_name = serializers.SerializerMethodField()
    customer_email = serializers.SerializerMethodField()
    customer_phone = serializers.SerializerMethodField()
    
    # 🔥 2. Items za order (Ondoa source='items' kwa sababu jina la field ni 'items')
    items = OrderItemSerializer(many=True, read_only=True)
    
    # 🔥 3. Payment (latest payment for this order)
    payment = serializers.SerializerMethodField()
    
    # 🔥 4. Dispute (latest dispute)
    dispute = serializers.SerializerMethodField()
    
    class Meta:
        model = Order
        fields = '__all__'
        read_only_fields = ['customer']
    
    def get_customer_name(self, obj):
        """Pata jina la mteja kutoka Profile"""
        if obj.customer:
            return obj.customer.full_name or obj.customer.username or 'N/A'
        # Fallback: parse from customer_location
        if obj.customer_location:
            parts = obj.customer_location.split('|')
            if len(parts) > 0:
                return parts[0].strip()
        return 'N/A'
    
    def get_customer_email(self, obj):
        """Pata email ya mteja"""
        if obj.customer and obj.customer.user:
            return obj.customer.user.email or 'N/A'
        return 'N/A'
    
    def get_customer_phone(self, obj):
        """Pata simu - parse kutoka customer_location (kwa sababu Profile haina 'phone')"""
        # Fallback: parse kutoka customer_location
        # Format: "chacha magige | Gongo la mboto, House No. 56 | Simu: 0610768845"
        if obj.customer_location:
            parts = obj.customer_location.split('|')
            for part in parts:
                if 'Simu:' in part or 'Phone:' in part:
                    phone = part.replace('Simu:', '').replace('Phone:', '').strip()
                    return phone
        return 'N/A'
    
    def get_payment(self, obj):
        """Pata payment ya order hii (kama Payment model ipo)"""
        try:
            from api.models import Payment  # au jina la model yako
            payment = Payment.objects.filter(order_id=obj.id).first()
            if payment:
                return {
                    'id': str(payment.id),
                    'amount': str(payment.amount),
                    'status': payment.status,
                    'method': payment.method or obj.payment_method,
                    'transaction_id': getattr(payment, 'transaction_id', None),
                    'paid_at': payment.paid_at,
                }
        except Exception as e:
            pass
        
        # Fallback: tengeneza kutoka Order fields
        return {
            'method': obj.payment_method or 'N/A',
            'status': 'paid' if obj.status in ['received', 'approved', 'completed'] else 'pending',
            'amount': str(obj.grand_total),
        }
    
    def get_dispute(self, obj):
        """Pata dispute ya order hii"""
        try:
            from api.models import Dispute
            dispute = Dispute.objects.filter(order=obj).first()
            if dispute:
                return {
                    'id': str(dispute.id),
                    'reason': dispute.reason,
                    'status': dispute.status,
                    'description': dispute.description,
                    'created_at': dispute.created_at,
                }
        except Exception:
            pass
        return None


        
class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    receiver_name = serializers.SerializerMethodField()
    sender_avatar = serializers.SerializerMethodField()
    receiver_avatar = serializers.SerializerMethodField()
    sender_id = serializers.UUIDField(read_only=True)
    receiver_id = serializers.UUIDField(read_only=True)
    
    class Meta:
        model = Message
        fields = ['id', 'sender', 'receiver', 'sender_id', 'receiver_id', 
                 'content','image', 'created_at', 'is_read', 'sender_name', 'receiver_name', 'sender_avatar', 'receiver_avatar']

        read_only_fields = ['image']  

    
    def get_sender_name(self, obj):
        # 🔥 LAZIMA: Angalia kama kuna store kwanza!
        if obj.sender and hasattr(obj.sender, 'store'):
            return obj.sender.store.store_name  # Hii inarudisha Jina la Store!
        return obj.sender.full_name if obj.sender else None
    
    def get_receiver_name(self, obj):
        # 🔥 LAZIMA: Angalia kama kuna store kwanza!
        if obj.receiver and hasattr(obj.receiver, 'store'):
            return obj.receiver.store.store_name  # Hii inarudisha Jina la Store!
        return obj.receiver.full_name if obj.receiver else None

    def get_sender_avatar(self, obj):
        if obj.sender and hasattr(obj.sender, 'store'):
            return obj.sender.store.store_logo
        return obj.sender.avatar_url if obj.sender else None

    def get_receiver_avatar(self, obj):
        if obj.receiver and hasattr(obj.receiver, 'store'):
            return obj.receiver.store.store_logo
        return obj.receiver.avatar_url if obj.receiver else None

class StoreStatusSerializer(serializers.ModelSerializer):
    media_file = serializers.FileField(write_only=True, required=False)
    store_id = serializers.UUIDField(write_only=True) # 🔥 Ongeza hii

    class Meta:
        model = StoreStatus
        fields = ['id', 'store', 'store_id', 'media_type', 'media_url', 'media_file', 'caption', 'views_count', 'created_at', 'expires_at', 'is_active']
        read_only_fields = ['views_count', 'created_at', 'expires_at', 'is_active', 'media_url', 'store']

    def create(self, validated_data):
        store_id = validated_data.pop('store_id')
        media_file = validated_data.pop('media_file', None)
        
        status_obj = StoreStatus.objects.create(store_id=store_id, **validated_data)
        
        if media_file:
            try:
                import cloudinary.uploader
                result = cloudinary.uploader.upload(
                    media_file, 
                    folder="store_statuses",
                    resource_type="auto"
                )
                status_obj.media_url = result['secure_url']
                status_obj.save(update_fields=['media_url'])
            except Exception as e:
                print(f"❌ [Cloudinary] Status upload failed: {e}")
                raise serializers.ValidationError({"media_file": "Imeshindikana kupakia faili."})
        
        return status_obj

# ============================================================
# 🔥 PRODUCT REVIEW SERIALIZER
# ============================================================
class ProductReviewSerializer(serializers.ModelSerializer):
    # Tunachukua jina la mtumiaji kutoka Profile
    name = serializers.CharField(source='user.full_name', read_only=True)
    
    # Tunatengeneza tarehe nzuri
    date = serializers.SerializerMethodField()

    class Meta:
        model = ProductReview
        fields = ['id', 'name', 'rating', 'comment', 'date', 'is_verified_purchase', 'helpful_count']
        read_only_fields = ['is_verified_purchase', 'helpful_count']

    def get_date(self, obj):
        # Format: "12 Jan, 2025"
        return obj.created_at.strftime("%d %b, %Y")



class AgentTestimonialSerializer(serializers.ModelSerializer):
    store_name = serializers.CharField(source='store.store_name', read_only=True)

    class Meta:
        model = AgentTestimonial
        fields = ['id', 'store_name', 'is_verified_store', 'rating', 'comment', 'created_at']

class AgentReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.full_name', read_only=True)

    class Meta:
        model = AgentReview
        fields = ['id', 'agent', 'user', 'user_name', 'rating', 'comment', 'created_at']
        read_only_fields = ['user', 'agent', 'created_at']  # 🔥 Ongeza created_at


# ============================================================
# 🔥 COUPON SERIALIZER (MPYA)
# ============================================================
class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = '__all__'
        read_only_fields = [
            'id', 'user', 'code', 'is_gift', 'is_used', 'used_at', 'created_at'
        ]


class AgentSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='profile.full_name', read_only=True)
    profile_image = serializers.URLField(source='profile.avatar_url', read_only=True)
    bio = serializers.CharField(source='profile.bio', read_only=True)
    profile_id = serializers.UUIDField(source='profile.id', read_only=True)
    category_name = serializers.CharField(source='category.name', read_only=True, allow_null=True)
    category_name_sw = serializers.CharField(source='category.name_sw', read_only=True, allow_null=True)
    testimonials = AgentTestimonialSerializer(many=True, read_only=True)
    reviews = AgentReviewSerializer(many=True, read_only=True)

    # 🔥 Maduka ambayo Winga ameidhinishwa
    approved_stores = serializers.SerializerMethodField()

    class Meta:
        model = Agent
        fields = [
            'id', 'profile_id', 'name', 'profile_image', 'bio', 'bio_sw',
            'is_verified', 'location', 'rating', 'deals_closed',
            'clients_served', 'verified_stores', 'experience_years',
            'followers_count', 'specialization', 'category_id',
            'category_name', 'category_name_sw', 'messenger_url',
            'tweet', 'tweet_sw', 'status', 'testimonials', 'reviews',
            'phone', 'physical_address', 'id_type', 'id_number',
            'id_image_url', 'selfie_url', 'application_status', 'applied_at',
            # 🔥 MPYA
            'approved_stores',
        ]

    def get_approved_stores(self, obj):
        from products.models import StoreAgentRequest, StoreEngine

        # Pata store IDs ambazo Winga huyu ameidhinishwa
        approved_reqs = StoreAgentRequest.objects.filter(
            agent=obj, status='approved'
        ).values_list('store_id', flat=True)

        stores = StoreEngine.objects.filter(id__in=approved_reqs)

        return [
            {
                'id': str(s.id),
                'store_name': s.store_name,
                'store_logo_url': getattr(s, 'store_logo_url', None) or (
                    s.store_logo.url if getattr(s, 'store_logo', None) else None
                ),
                'store_banner_url': getattr(s, 'store_banner_url', None) or (
                    s.store_banner.url if getattr(s, 'store_banner', None) else None
                ),
                'city': s.city,
                'physical_address': s.physical_address,
                'is_verified': s.is_verified,
                'rating': float(getattr(s, 'rating', 0) or 0),
            }
            for s in stores
        ]

class StoreAgentRequestSerializer(serializers.ModelSerializer):
    agent_name = serializers.CharField(source='agent.profile.full_name', read_only=True)
    store_name = serializers.CharField(source='store.store_name', read_only=True)
    category_name = serializers.CharField(source='category.name', read_only=True, allow_null=True)

    # 🔥 Vuta location kutoka Agent
    location = serializers.SerializerMethodField()

    # 🔥 Taarifa za ziada za Winga
    agent_profile = serializers.SerializerMethodField()
    agent_rating = serializers.SerializerMethodField()
    agent_deals = serializers.SerializerMethodField()
    agent_clients = serializers.SerializerMethodField()
    agent_stores = serializers.SerializerMethodField()

    class Meta:
        model = StoreAgentRequest
        fields = '__all__'
        read_only_fields = ['agent', 'status', 'created_at', 'responded_at']

    def get_location(self, obj):
        if obj.agent and getattr(obj.agent, 'location', None):
            return obj.agent.location
        if getattr(obj, 'physical_address', None):
            return obj.physical_address
        if obj.agent and getattr(obj.agent, 'physical_address', None):
            return obj.agent.physical_address
        return '—'

    def get_agent_profile(self, obj):
        profile = obj.agent.profile if obj.agent and obj.agent.profile else None
        if not profile:
            return {}

        # 🔥 phone ipo kwenye Agent, sio Profile
        phone = (
            getattr(obj.agent, 'phone', None)
            or getattr(profile, 'phone_number', None)
            or getattr(profile, 'phone', None)
            or ''
        )

        return {
            'full_name': profile.full_name,
            'email': profile.email,
            'username': getattr(profile, 'username', None),
            'avatar_url': getattr(profile, 'avatar_url', None),
            'phone_number': phone,
        }

    def get_agent_rating(self, obj):
        return float(obj.agent.rating) if obj.agent and obj.agent.rating is not None else 0.0

    def get_agent_deals(self, obj):
        return obj.agent.deals_closed if obj.agent else 0

    def get_agent_clients(self, obj):
        return obj.agent.clients_served if obj.agent else 0

    def get_agent_stores(self, obj):
        return obj.agent.verified_stores if obj.agent else 0
    
class FavoriteSerializer(serializers.ModelSerializer):
    product = ProductsEngineSerializer(read_only=True)
    product_id = serializers.UUIDField(write_only=True)

    class Meta:
        model = Favorite
        fields = ['id', 'product', 'product_id', 'created_at']

    def create(self, validated_data):
        product_id = validated_data.pop('product_id')
        try:
            product = ProductsEngine.objects.get(id=product_id)
        except ProductsEngine.DoesNotExist:
            raise serializers.ValidationError({'product_id': 'Bidhaa haipo.'})

        # Zuia duplicate
        request = self.context.get('request')
        profile = request.user.profile if request and request.user.is_authenticated else None

        if profile and Favorite.objects.filter(user=profile, product=product).exists():
            raise serializers.ValidationError({'detail': 'Bidhaa hii tayari ipo kwenye favorites.'})

        return Favorite.objects.create(**validated_data, product=product)