from django.db import models
from django.contrib.auth import get_user_model
import uuid
from PIL import Image                    
from io import BytesIO                   
from django.core.files.base import ContentFile 
from django.utils import timezone
from datetime import timedelta

User = get_user_model()



def convert_to_webp(image_field):
    """
    Convert uploaded images to WebP format.
    Preserves transparency where possible.
    """

    if not image_field:
        return None

    # Kama ni URL au tayari ni WebP, usibadilishe
    if isinstance(image_field, str):
        return image_field

    if image_field.name.lower().endswith('.webp'):
        return image_field

    try:
        # Rudisha file pointer mwanzo
        image_field.seek(0)

        img = Image.open(image_field)

        # Hifadhi transparency kwa PNG/GIF zenye transparency
        if img.mode not in ("RGB", "RGBA"):
            if "transparency" in img.info:
                img = img.convert("RGBA")
            else:
                img = img.convert("RGB")

        output = BytesIO()

        img.save(
            output,
            format="WEBP",
            quality=80,
            optimize=True
        )

        output.seek(0)

        # Tengeneza jina jipya la .webp
        original_name = image_field.name.rsplit(".", 1)[0]
        new_name = original_name + ".webp"

        return ContentFile(output.read(), name=new_name)

    except Exception as e:
        print(f"WebP conversion error: {e}")
        return image_field


# --- CATEGORY ---
class Category(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    icon_name = models.CharField(max_length=100)
    name = models.CharField(max_length=200)
    name_sw = models.CharField(max_length=200, blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'categories'
        
        # 🔥 ONGEZA HIZI INDEXES!
        indexes = [
            # Search indexes
            models.Index(fields=['name']),
            models.Index(fields=['name_sw']),
            models.Index(fields=['icon_name']),
            
            # Sorting
            models.Index(fields=['-created_at']),  # Descending
            
            # Composite indexes
            models.Index(fields=['name', 'name_sw']),
            models.Index(fields=['icon_name', 'name']),
        ]

    def __str__(self):
        return self.name


# --- SUB CATEGORY ---
class SubCategory(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='subcategories')
    icon_name = models.CharField(max_length=100)
    name = models.CharField(max_length=200)
    name_sw = models.CharField(max_length=200, blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sub_categories'
        
        # 🔥 ONGEZA HIZI INDEXES!
        indexes = [
            # Foreign key (Muhimu!)
            models.Index(fields=['category']),
            
            # Search indexes
            models.Index(fields=['name']),
            models.Index(fields=['name_sw']),
            
            # Sorting
            models.Index(fields=['-created_at']),  # Descending
            
            # Composite indexes
            models.Index(fields=['name', 'name_sw']),
            models.Index(fields=['category', 'name']),
            models.Index(fields=['category', 'name_sw']),
        ]

    def __str__(self):
        return self.name


# --- PRODUCTS ENGINE ---
class ProductsEngine(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    user = models.ForeignKey('Profile', on_delete=models.SET_NULL, null=True, blank=True, related_name='products')
    # NEW (Badilisha kuwa hivi):
    store = models.ForeignKey(
    'StoreEngine',
    on_delete=models.SET_NULL,
    null=True,
    blank=True,
    related_name='products',
    db_column='store_id'  # Hii inahakikisha column ya DB inabaki 'store_id'
    )
        # 🔥 1. Hii sasa inaenda kwenye SubCategory (category_id kwenye DB)
    sub_category = models.ForeignKey(
        SubCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='products_subcategory',
        db_column='category_id'  # 🔥 MUHIMU: Inahifadhi column ya DB kuwa 'category_id'
    )

    # 🔥 2. Hii inabaki kwenye Category (parent_category_id kwenye DB)
    parent_category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='parent_products'
    )

    # 🔥 3. Hii inabaki kwenye LeafCategory (leaf_category_id kwenye DB)
    leaf_category = models.ForeignKey(
        'LeafCategory',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='products'
    )
    brand_id = models.UUIDField(null=True, blank=True)

    name = models.CharField(max_length=255)
    sku = models.CharField(max_length=100, blank=True, null=True)
    barcode = models.CharField(max_length=100, blank=True, null=True)
    description = models.TextField(blank=True, null=True)

    cover_image = models.ImageField(upload_to='product_covers/', blank=True, null=True)

    price = models.DecimalField(max_digits=15, decimal_places=2)
    original_price = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    stock_quantity = models.IntegerField(default=0)
    compare_at_price = models.DecimalField(max_digits=15, decimal_places=2, default=0)

    specifications = models.JSONField(default=dict, blank=True)
    price_tiers = models.JSONField(default=list, blank=True)
    colors = models.JSONField(default=list, blank=True)
    size_stock = models.JSONField(default=dict, blank=True)
    available_sizes = models.JSONField(default=list, blank=True)
    dimensions = models.JSONField(default=dict, blank=True)
    target_audience = models.JSONField(default=list, blank=True)

    is_wholesale = models.BooleanField(default=False)
    is_retail = models.BooleanField(default=True)
    is_approved = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False)
    is_flash_sale = models.BooleanField(default=False)
    enable_sizes = models.BooleanField(default=True)
    has_colors = models.BooleanField(default=False)
    enable_pickup = models.BooleanField(default=False)

    shipping_method = models.CharField(max_length=50, default='fixed')
    shipping_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_rate_per_km = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_base_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_default_distance = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_dar_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_outside_dar_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_remote_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_stock_cost = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    expected_total_profit = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    maintenance_fee = models.DecimalField(max_digits=15, decimal_places=2, default=0)

    gender = models.CharField(max_length=50, blank=True, null=True)
    warranty_months = models.IntegerField(default=0)
    weight = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    weight_unit = models.CharField(max_length=10, blank=True, null=True)
    store_address = models.TextField(blank=True, null=True)
    material = models.CharField(max_length=255, blank=True, null=True)
    moq = models.IntegerField(default=1)
    views = models.IntegerField(default=0)
    order_count = models.IntegerField(default=0)
    average_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    total_reviews = models.IntegerField(default=0)
    size_format = models.CharField(max_length=50, default='standard')
    condition = models.CharField(max_length=50, default='new')
    engine_index = models.IntegerField(default=0)
    price_per_meter = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    price_per_foot = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    created_at = models.DateTimeField(auto_now_add=True)

    sale_end_date = models.DateTimeField(null=True, blank=True)
    offer_started_at = models.DateTimeField(null=True, blank=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    approved_by = models.UUIDField(null=True, blank=True)
    fee_due_date = models.DateTimeField(null=True, blank=True)
    discount = models.DecimalField(max_digits=5, decimal_places=2, default=0)


    class Meta:
        db_table = 'products_engines'
        
        # 🔥 ONGEZA HIZI INDEXES ZOTE!
        indexes = [
            # 1. Foreign Keys (Muhimu sana!)
            models.Index(fields=['user']),
            models.Index(fields=['store_id']),
            models.Index(fields=['sub_category']),  # category_id kwenye DB
            models.Index(fields=['parent_category']),
            models.Index(fields=['leaf_category']),
            models.Index(fields=['brand_id']),
            
            # 2. Filtering (Kwa queries za kawaida)
            models.Index(fields=['is_approved']),
            models.Index(fields=['is_featured']),
            models.Index(fields=['is_flash_sale']),
            models.Index(fields=['is_wholesale']),
            models.Index(fields=['is_retail']),
            models.Index(fields=['enable_sizes']),
            models.Index(fields=['has_colors']),
            models.Index(fields=['enable_pickup']),
            
            # 3. Sorting (Kwa trending, new arrivals)
            models.Index(fields=['-views']),  # Descending
            models.Index(fields=['-created_at']),  # Descending
            models.Index(fields=['price']),
            models.Index(fields=['average_rating']),
            models.Index(fields=['order_count']),
            
            # 4. Search (Kwa name, sku, barcode)
            models.Index(fields=['name']),
            models.Index(fields=['sku']),
            models.Index(fields=['barcode']),
            
            # 5. Composite Indexes (Muhimu sana kwa queries zenye filters nyingi!)
            # Trending products (is_approved + views)
            models.Index(fields=['is_approved', '-views']),
            
            # New arrivals (is_approved + created_at)
            models.Index(fields=['is_approved', '-created_at']),
            
            # Products za store (store_id + is_approved)
            models.Index(fields=['store_id', 'is_approved']),
            
            # Products za category (leaf_category + is_approved)
            models.Index(fields=['leaf_category', 'is_approved']),
            
            # Products za subcategory (sub_category + is_approved)
            models.Index(fields=['sub_category', 'is_approved']),
            
            # Products za parent category (parent_category + is_approved)
            models.Index(fields=['parent_category', 'is_approved']),
            
            # Featured products (is_featured + is_approved)
            models.Index(fields=['is_featured', 'is_approved']),
            
            # Flash sale products (is_flash_sale + is_approved)
            models.Index(fields=['is_flash_sale', 'is_approved']),
            
            # Wholesale products (is_wholesale + is_approved)
            models.Index(fields=['is_wholesale', 'is_approved']),
            
            # Retail products (is_retail + is_approved)
            models.Index(fields=['is_retail', 'is_approved']),
            
            # Store + Category (Kwa store page)
            models.Index(fields=['store_id', 'leaf_category', 'is_approved']),
            
            # Store + Subcategory
            models.Index(fields=['store_id', 'sub_category', 'is_approved']),
            
            # Price range (is_approved + price)
            models.Index(fields=['is_approved', 'price']),
            
            # Rating (is_approved + average_rating)
            models.Index(fields=['is_approved', '-average_rating']),
            
            # Order count (is_approved + order_count)
            models.Index(fields=['is_approved', '-order_count']),
            
            # 6. Partial Indexes (Kwa cover_image)
            models.Index(fields=['cover_image'])  # Django handles NULL automatically
        ]

    def save(self, *args, **kwargs):
        if self.cover_image:
            self.cover_image = convert_to_webp(self.cover_image)

        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


# --- LEAF CATEGORY ---
class LeafCategory(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sub_category = models.ForeignKey(SubCategory, on_delete=models.CASCADE, related_name='leaf_categories')
    created_at = models.DateTimeField(auto_now_add=True)
    name = models.CharField(max_length=255)
    name_sw = models.CharField(max_length=255, blank=True, null=True)

    require_gender = models.BooleanField(default=False)
    require_size = models.BooleanField(default=False)
    color_required = models.BooleanField(default=False)
    warranty_required = models.BooleanField(default=False)
    weight_required = models.BooleanField(default=False)
    dimensions_required = models.BooleanField(default=False)
    bulk_pricing_tiers = models.BooleanField(default=False)

    min_stock_warning = models.IntegerField(default=5)

    measurement_unit = models.CharField(max_length=50, blank=True, null=True)
    size_format = models.CharField(max_length=50, blank=True, null=True)
    material_type = models.CharField(max_length=100, blank=True, null=True)
    icon_name = models.CharField(max_length=100, blank=True, null=True)
    color_hex = models.CharField(max_length=10, blank=True, null=True)
    meta_title = models.CharField(max_length=255, blank=True, null=True)
    meta_description = models.TextField(blank=True, null=True)

    condition_options = models.JSONField(default=list, blank=True, null=True)
    custom_fields = models.JSONField(default=dict, blank=True, null=True)
    specs = models.JSONField(default=list, blank=True, null=True)

    class Meta:
        db_table = 'leaf_categories'
        
        # 🔥 ONGEZA HIZI INDEXES!
        indexes = [
            # Foreign key (Muhimu!)
            models.Index(fields=['sub_category']),
            
            # Search indexes
            models.Index(fields=['name']),
            models.Index(fields=['name_sw']),
            models.Index(fields=['icon_name']),
            models.Index(fields=['meta_title']),
            models.Index(fields=['meta_description']),
            
            # Boolean indexes
            models.Index(fields=['require_gender']),
            models.Index(fields=['require_size']),
            models.Index(fields=['color_required']),
            models.Index(fields=['warranty_required']),
            models.Index(fields=['weight_required']),
            models.Index(fields=['dimensions_required']),
            models.Index(fields=['bulk_pricing_tiers']),
            
            # Other field indexes
            models.Index(fields=['min_stock_warning']),
            models.Index(fields=['measurement_unit']),
            models.Index(fields=['size_format']),
            models.Index(fields=['material_type']),
            models.Index(fields=['color_hex']),
            
            # Sorting
            models.Index(fields=['-created_at']),  # Descending
            
            # Composite indexes
            models.Index(fields=['name', 'name_sw']),
            models.Index(fields=['sub_category', 'name']),
            models.Index(fields=['sub_category', 'name_sw']),
            models.Index(fields=['sub_category', 'require_gender']),
            models.Index(fields=['sub_category', 'require_size']),
            models.Index(fields=['sub_category', 'color_required']),
        ]

    def __str__(self):
        return self.name


# --- PROFILE ---
class Profile(models.Model):
    ROLE_CHOICES = [
        ('super_admin', 'Super Admin'),
        ('admin', 'Admin'),
        ('supplier', 'Supplier'),
        ('buyer', 'Buyer'),
        ('agent', 'Agent'),  # 🔥 Winga
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, null=True, blank=True, related_name='profile')
    full_name = models.CharField(max_length=255)
    avatar_url = models.URLField(max_length=500, blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)
    username = models.CharField(max_length=150, blank=True, null=True, unique=True)
    bio = models.TextField(blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    role = models.CharField(max_length=50, choices=ROLE_CHOICES, blank=True, null=True)  # 🔥 HAPA
    is_otp_verified = models.BooleanField(default=False)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    class Meta:
        db_table = 'profiles'

    def __str__(self):
        return self.full_name or self.username or str(self.id)


# --- PRODUCT VARIATION ---
class ProductVariation(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(ProductsEngine, on_delete=models.CASCADE, related_name='variations')
    sku = models.CharField(max_length=100, blank=True, null=True)
    color_name = models.CharField(max_length=100, blank=True, null=True)
    color_image = models.URLField(max_length=500, blank=True, null=True)
    size_value = models.CharField(max_length=50, blank=True, null=True)
    price = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    stock_quantity = models.IntegerField(default=0)
    total_stock = models.IntegerField(default=0)
    marketplace_price = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    marketplace_stock = models.IntegerField(default=0)
    marketplace_image = models.URLField(max_length=500, blank=True, null=True)

    size_stock = models.JSONField(default=dict, blank=True)
    variant_specifications = models.JSONField(default=dict, blank=True)
    variant_images_array = models.JSONField(default=list, blank=True)
    attributes = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'product_variations'

    def __str__(self):
        return self.sku or f"Variation of {self.product.name}"

# --- PRODUCT MEDIA ---
class ProductMedia(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(ProductsEngine, on_delete=models.CASCADE, related_name='media')
    media_type = models.CharField(max_length=20)  # 'cover', 'gallery', 'video', 'color_image'
    
    # 🔥 MUHIMU: Tumia URLField kwa sababu Cloudinary inatengeneza URL!
    # media_file haihitajiki kwa sababu hatuhifadhi faili kwenye server ya Django.
    media_url = models.URLField(max_length=500, blank=True, null=True) 
    
    display_order = models.IntegerField(default=0)
    is_promo_video = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'product_media'

    def __str__(self):
        return f"{self.media_type} for {self.product.name}"

# --- ORDER ---
class Order(models.Model):
    # 🔥 1. ONGEZA CHOICES ZA STATUS (Hii inasaidia kuzuia makosa ya kuweka status isiyo sahihi)
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('received', 'Received'),
        ('processing', 'Processing'),
        ('shipped', 'Shipped'),
        ('delivered', 'Delivered'),
        ('cancelled', 'Cancelled'),
        ('refunded', 'Refunded'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer = models.ForeignKey(Profile, on_delete=models.SET_NULL, null=True, blank=True, related_name='orders')
    store_id = models.UUIDField()
    
    # 🔥 2. BADILISHA STATUS IWE NA CHOICES
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='pending')
    
    order_number = models.CharField(max_length=50, unique=True)
    customer_location = models.TextField(blank=True, null=True)
    customer_feedback = models.TextField(blank=True, null=True)
    payment_method = models.CharField(max_length=50, blank=True, null=True)
    shipping_method = models.CharField(max_length=100, blank=True, null=True)
    shipping_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    grand_total = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    total_items = models.IntegerField(default=0)
    customer_rating = models.DecimalField(max_digits=3, decimal_places=1, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)
    working_date = models.DateTimeField(null=True, blank=True)
    feedback_date = models.DateTimeField(null=True, blank=True)
    day_of_week = models.CharField(max_length=20, blank=True, null=True)
    fiscal_year = models.CharField(max_length=20, blank=True, null=True)
    month_year = models.CharField(max_length=20, blank=True, null=True)

    # 🔥 3. ONGEZA FIELDS ZA CANCELLATION
    cancelled_at = models.DateTimeField(null=True, blank=True) # Lini ilifutwa
    cancelled_by = models.ForeignKey(
        Profile, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='cancelled_orders' # Nani alifuta (Mteja au Supplier)
    )
    cancellation_reason = models.TextField(blank=True, null=True) # Kwa nini ilifutwa

    class Meta:
        db_table = 'orders'
        
        # 🔥 4. ONGEZA INDEXES KWA AJILI YA UTENDAJI (PERFORMANCE)
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['-created_at']),
            models.Index(fields=['customer', 'status']),
            models.Index(fields=['store_id', 'status']),
            models.Index(fields=['order_number']),
        ]

    def __str__(self):
        return self.order_number or str(self.id)


# --- ORDER ITEM ---
class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    variant = models.ForeignKey(ProductVariation, on_delete=models.SET_NULL, null=True, blank=True, related_name='order_items')
    product = models.ForeignKey(ProductsEngine, on_delete=models.SET_NULL, null=True, blank=True, related_name='order_items')
    product_name = models.CharField(max_length=255, blank=True, null=True)
    sku = models.CharField(max_length=100, blank=True, null=True)
    category_name = models.CharField(max_length=255, blank=True, null=True)
    unit_price = models.DecimalField(max_digits=15, decimal_places=2)
    quantity = models.IntegerField(default=1)
    subtotal = models.DecimalField(max_digits=15, decimal_places=2)
    discount_amount = models.DecimalField(max_digits=15, decimal_places=2, default=0, blank=True, null=True)
    selected_color = models.CharField(max_length=100, blank=True, null=True)
    selected_size = models.CharField(max_length=50, blank=True, null=True)
    product_image = models.URLField(max_length=500, blank=True, null=True)

    class Meta:
        db_table = 'order_items'

    def __str__(self):
        return f"{self.quantity} x {self.product_name or 'Bidhaa'}"

# --- MESSAGE ---
class Message(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sender = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='sent_messages')
    receiver = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='received_messages')
    order = models.ForeignKey(Order, on_delete=models.SET_NULL, null=True, blank=True, related_name='messages')
    content = models.TextField()
    image = models.URLField(max_length=500, blank=True, null=True)
    is_read = models.BooleanField(default=False, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)  # ✅ ITAJAZA AUTOMATIC!


    class Meta:
        db_table = 'messages'

    def __str__(self):
        return f"{self.sender} -> {self.receiver}: {self.content[:20]}"


# --- DISPUTE ---
class Dispute(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='disputes')
    customer = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='disputes')
    product = models.ForeignKey(ProductsEngine, on_delete=models.SET_NULL, null=True, blank=True, related_name='disputes')
    store_id = models.UUIDField()
    product_name = models.CharField(max_length=255)
    reason = models.CharField(max_length=255)
    description = models.TextField()
    status = models.CharField(max_length=50, default='open')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'disputes'

    def __str__(self):
        return f"Dispute for Order {self.order.order_number} - {self.status}"


# --- ADVERTISEMENT ---
class Advertisement(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='advertisements')
    store = models.ForeignKey(
        'StoreEngine', 
        on_delete=models.CASCADE, 
        db_column='store_id', 
        related_name='advertisements',
        null=True, 
        blank=True
    )
    business_name = models.CharField(max_length=255)
    ad_type = models.CharField(max_length=50)
    description = models.TextField(blank=True, null=True)
    media_url = models.URLField(max_length=500, null=True, blank=True)
    media_type = models.CharField(max_length=50)
    status = models.CharField(max_length=50, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    rejected_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True, null=True)
    approved_by = models.ForeignKey(Profile, on_delete=models.SET_NULL, null=True, blank=True, related_name='approved_ads')
    rejected_by = models.ForeignKey(Profile, on_delete=models.SET_NULL, null=True, blank=True, related_name='rejected_ads')

    class Meta:
        db_table = 'advertisements'
        
        # 🔥 ONGEZA HIZI INDEXES!
        indexes = [
            # Foreign Keys
            models.Index(fields=['user']),
            models.Index(fields=['store_id']),
            models.Index(fields=['approved_by']),
            models.Index(fields=['rejected_by']),
            
            # Search indexes
            models.Index(fields=['business_name']),
            models.Index(fields=['ad_type']),
            models.Index(fields=['status']),
            models.Index(fields=['media_type']),
            
            # Sorting indexes
            models.Index(fields=['-created_at']),
            models.Index(fields=['-approved_at']),
            
            # Composite indexes
            models.Index(fields=['store_id', 'status']),
            models.Index(fields=['store_id', 'ad_type']),
            models.Index(fields=['status', '-created_at']),
            models.Index(fields=['status', 'ad_type']),
            models.Index(fields=['store_id', 'status', '-created_at']),
            models.Index(fields=['user', 'status']),
            models.Index(fields=['status', 'media_type']),
            models.Index(fields=['approved_by', 'status']),
        ]

    def __str__(self):
        return f"{self.business_name} - {self.ad_type}"


# --- ADMIN ---
class Admin(models.Model):
    id = models.OneToOneField(Profile, on_delete=models.CASCADE, primary_key=True, related_name='admin_profile')
    created_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'admins'

    def __str__(self):
        return f"Admin: {self.id.full_name or self.id.username}"


# --- STORE ENGINE ---
class StoreEngine(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='stores')

    is_verified = models.BooleanField(default=False)
    business_type = models.CharField(max_length=100, blank=True, null=True)
    tin_number = models.CharField(max_length=50, blank=True, null=True)
    phone_number = models.CharField(max_length=50, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    physical_address = models.TextField(blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    lead_time = models.CharField(max_length=100, blank=True, null=True)
    moq = models.CharField(max_length=100, blank=True, null=True)

    tin_image = models.ImageField(upload_to='tin_verification/', blank=True, null=True)

    google_maps_url = models.URLField(max_length=500, blank=True, null=True)
    packaging_type = models.CharField(max_length=100, blank=True, null=True)
    supply_capacity = models.CharField(max_length=100, blank=True, null=True)

    store_name = models.CharField(max_length=255)
    store_slug = models.CharField(max_length=255, blank=True, null=True)

    store_banner = models.ImageField(upload_to='store_banners/', blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    store_logo = models.ImageField(upload_to='store_logos/', blank=True, null=True)

    instagram_handle = models.CharField(max_length=100, blank=True, null=True)
    whatsapp_number = models.CharField(max_length=50, blank=True, null=True)
    specialist_tags = models.JSONField(default=list, blank=True)
    youtube_link = models.URLField(max_length=500, blank=True, null=True)
    status = models.CharField(max_length=50, default='active')
    twitter_handle = models.CharField(max_length=100, blank=True, null=True)
    tiktok_handle = models.CharField(max_length=100, blank=True, null=True)
    working_hours = models.CharField(max_length=255, blank=True, null=True)
    is_active = models.BooleanField(default=True)

    office_image_1 = models.CharField(max_length=500, blank=True, null=True) 
    office_image_2 = models.CharField(max_length=500, blank=True, null=True)
    office_image_3 = models.CharField(max_length=500, blank=True, null=True)

    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True, related_name='stores')
    sub_category_ids = models.JSONField(default=list, blank=True)

    store_index = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)

    total_sales = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    average_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    verification_status = models.CharField(max_length=50, default='pending')
    # Kwenye StoreEngine class, baada ya fields zilizopo:

    # 🔥 LOCATION FIELDS (GPS)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    class Meta:
        db_table = 'stores_engine'
        
        # 🔥 ONGEZA HIZI INDEXES!
        indexes = [
            # Foreign Keys
            models.Index(fields=['owner']),
            models.Index(fields=['category']),
            
            # Search indexes
            models.Index(fields=['store_name']),
            models.Index(fields=['store_slug']),
            models.Index(fields=['phone_number']),
            models.Index(fields=['email']),
            models.Index(fields=['city']),
            models.Index(fields=['physical_address']),
            models.Index(fields=['instagram_handle']),
            models.Index(fields=['whatsapp_number']),
            models.Index(fields=['twitter_handle']),
            models.Index(fields=['tiktok_handle']),
            
            # Boolean indexes
            models.Index(fields=['is_verified']),
            models.Index(fields=['is_active']),
            
            # Status indexes
            models.Index(fields=['status']),
            models.Index(fields=['verification_status']),
            
            # Sorting indexes
            models.Index(fields=['-created_at']),
            models.Index(fields=['-total_sales']),
            models.Index(fields=['-average_rating']),
            models.Index(fields=['store_index']),
            
            # Business type
            models.Index(fields=['business_type']),
            
            # Composite indexes
            models.Index(fields=['category', 'is_active']),
            models.Index(fields=['category', 'is_verified']),
            models.Index(fields=['category', 'status']),
            models.Index(fields=['is_active', 'is_verified']),
            models.Index(fields=['is_active', 'verification_status']),
            models.Index(fields=['store_name', 'city']),
            models.Index(fields=['city', 'is_active']),
            models.Index(fields=['category', '-average_rating']),
            models.Index(fields=['is_verified', '-average_rating']),
        ]

    def save(self, *args, **kwargs):

        if self.store_logo:
            self.store_logo = convert_to_webp(self.store_logo)

        if self.store_banner:
            self.store_banner = convert_to_webp(self.store_banner)

        if self.tin_image:
            self.tin_image = convert_to_webp(self.tin_image)

        super().save(*args, **kwargs)

    def __str__(self):
        return self.store_name


# ============================================================
# 🔥 MODELS ZILIZOKOSEA ZIMEONGEWA HAPA CHINI (AFTER StoreEngine)
# ============================================================

# --- SHIPPING METHOD ---
class ShippingMethod(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    store = models.ForeignKey(StoreEngine, on_delete=models.CASCADE, related_name='shipping_methods')
    label = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    price_local = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    price_national = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'shipping_methods'

    def __str__(self):
        return self.label


# --- BRAND ---
class Brand(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    logo = models.ImageField(upload_to='brands/', blank=True, null=True)

    class Meta:
        db_table = 'brands'

    def __str__(self):
        return self.name


# --- LEAD ---
class Lead(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # 🔥 Weka null=True, blank=True ili kama store haipo, isilete kosa
    store = models.ForeignKey(StoreEngine, on_delete=models.CASCADE, related_name='leads', null=True, blank=True) 
    
    customer_name = models.CharField(max_length=255, blank=True, null=True)
    phone_number = models.CharField(max_length=50, blank=True, null=True) # 🔥 ONGEZA HII (Kwa simu ya mteja)
    email = models.EmailField(blank=True, null=True) # 🔥 Weka blank=True, null=True
    message = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'leads'

    def __str__(self):
        return f"{self.customer_name or self.phone_number} - {self.store}"

# --- OTP MODEL (Kwa Forgot Password) ---
class OTPModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField()
    otp = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)
    is_used = models.BooleanField(default=False)
    
    class Meta:
        db_table = 'otp_codes'
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['otp']),
            models.Index(fields=['email', 'otp']),
            models.Index(fields=['created_at']),
            models.Index(fields=['is_used']),
            models.Index(fields=['email', 'is_used']),
        ]
    
    def is_expired(self):
        """Check if OTP is expired (5 minutes)"""
        from django.utils import timezone
        from datetime import timedelta
        return timezone.now() > self.created_at + timedelta(minutes=5)
    
    def __str__(self):
        return f"{self.email} - {self.otp}"


    # --- SITE VISIT / ANALYTICS ---
class SiteVisit(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Hifadhi taarifa za mtu aliyetembelea
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, null=True)
    
    # Njia aliyotembelea (Mfano: '/', '/products/123', '/search')
    path = models.CharField(max_length=255)
    
    # Kama alitumia search bar, neno alilotafuta lihifadhiwe hapa
    search_query = models.CharField(max_length=255, blank=True, null=True)
    
    # Tarehe na muda
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'site_visits'
        indexes = [
            models.Index(fields=['-timestamp']), # Kwa ajili ya kupanga kwa siku
            models.Index(fields=['path']),
            models.Index(fields=['search_query']), # Kwa kutafuta "skyfall"
        ]

    def __str__(self):
        return f"{self.path} - {self.timestamp.strftime('%Y-%m-%d %H:%M')}"


# --- STORE STATUS (Kama WhatsApp/Instagram Status) ---
class StoreStatus(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Duka linalomiliki status hii
    store = models.ForeignKey(
        StoreEngine, 
        on_delete=models.CASCADE, 
        related_name='statuses'
    )
    
    # Aina ya status (Picha au Video)
    MEDIA_TYPE_CHOICES = [
        ('image', 'Image'),
        ('video', 'Video'),
    ]
    media_type = models.CharField(max_length=10, choices=MEDIA_TYPE_CHOICES, default='image')
    
    # URL ya picha/video (Tumia URLField kwa sababu unatumia Cloudinary)
    media_url = models.URLField(max_length=500, blank=True, null=True) # 🔥 Weka blank=True, null=True
    
    # 🔥 ONGEZA HII: Field ya kupokea faili kabla ya ku-upload Cloudinary
    media_file = models.FileField(upload_to='store_statuses/', blank=True, null=True)
    
    # Caption/Ujumbe wa mfanyabiashara
    caption = models.TextField(blank=True, null=True)
    
    # Idadi ya waliotazama (Views)
    views_count = models.IntegerField(default=0)
    
    # Muda wa status (auto-add)
    created_at = models.DateTimeField(auto_now_add=True)
    
    # 🔥 Muda wa mwisho (Saa 24 baadaye) - Hii itatusaidia kufuta/ku-filter status za zamani
    expires_at = models.DateTimeField()
    
    # Hali ya status (Active au Expired)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'store_statuses'
        ordering = ['-created_at']  # Mpya kwanza
        indexes = [
            models.Index(fields=['store', 'is_active']),
            models.Index(fields=['expires_at']),
            models.Index(fields=['-created_at']),
        ]

    def save(self, *args, **kwargs):
        # Kama expires_at haijawekwa, weka saa 24 kutoka sasa
        if not self.expires_at:
            from django.utils import timezone
            from datetime import timedelta
            self.expires_at = timezone.now() + timedelta(hours=24)
        
        # Kama muda umepita, weka is_active = False
        from django.utils import timezone
        if timezone.now() > self.expires_at:
            self.is_active = False
            
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Status by {self.store.store_name} - {self.created_at.strftime('%Y-%m-%d %H:%M')}"

# --- PRODUCT REVIEW (Kwa ajili ya Maoni ya Wateja) ---
class ProductReview(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(ProductsEngine, on_delete=models.CASCADE, related_name='reviews')
    user = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='reviews')
    
    rating = models.IntegerField(default=5) # Nyota 1 hadi 5
    comment = models.TextField()
    
    # Logic: Kama mtumiaji alinunua bidhaa hii, tunaweka True
    is_verified_purchase = models.BooleanField(default=False) 
    
    helpful_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'product_reviews'
        ordering = ['-created_at']
        # 🔥 Kuzuia mtumiaji kuandika review zaidi ya moja kwa bidhaa moja
        unique_together = ('product', 'user') 
        
        indexes = [
            models.Index(fields=['product', '-created_at']),
            models.Index(fields=['user']),
            models.Index(fields=['rating']),
        ]

    def __str__(self):
        return f"{self.user.full_name or self.user.username} - {self.product.name} ({self.rating} Stars)"

# ============================================================
# 🔥 AGENT (WINGA) MODELS
# ============================================================

class Agent(models.Model):
    """Winga / Mdalali anayeunganisha wateja na maduka."""
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('active', 'Active'),
        ('suspended', 'Suspended'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    profile = models.OneToOneField(Profile, on_delete=models.CASCADE, related_name='agent_profile')

    is_verified = models.BooleanField(default=False)
    location = models.CharField(max_length=100, blank=True, null=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    deals_closed = models.IntegerField(default=0)
    clients_served = models.IntegerField(default=0)
    verified_stores = models.IntegerField(default=0)
    experience_years = models.IntegerField(default=0)
    followers_count = models.IntegerField(default=0)

    specialization = models.CharField(max_length=150, blank=True, null=True)
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True, related_name='agents')

    messenger_url = models.URLField(max_length=500, blank=True, null=True)
    bio_sw = models.TextField(blank=True, null=True)
    tweet = models.TextField(blank=True, null=True)
    tweet_sw = models.TextField(blank=True, null=True)

    # 🔥 FIELDS MPYA ZA APPLICATION
    phone = models.CharField(max_length=50, blank=True, null=True)
    physical_address = models.TextField(blank=True, null=True)
    id_type = models.CharField(max_length=50, blank=True, null=True)
    id_number = models.CharField(max_length=100, blank=True, null=True)
    id_image_url = models.URLField(max_length=500, blank=True, null=True)
    selfie_url = models.URLField(max_length=500, blank=True, null=True)
    application_status = models.CharField(max_length=20, default='draft')
    applied_at = models.DateTimeField(null=True, blank=True)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'agents'
        indexes = [
            models.Index(fields=['profile']),
            models.Index(fields=['is_verified']),
            models.Index(fields=['status']),
            models.Index(fields=['-rating']),
            models.Index(fields=['-followers_count']),
            models.Index(fields=['-deals_closed']),
            models.Index(fields=['category']),
            models.Index(fields=['location']),
        ]

    def __str__(self):
        return self.profile.full_name or self.profile.username or str(self.id)


class StoreAgentRequest(models.Model):
    """Ombi la Winga kuunganishwa na Duka."""
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    store = models.ForeignKey(StoreEngine, on_delete=models.CASCADE, related_name='agent_requests')
    agent = models.ForeignKey(Agent, on_delete=models.CASCADE, related_name='store_requests')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    message = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)

    # 🔥 FIELDS MPYA
    phone = models.CharField(max_length=50, blank=True, null=True)
    physical_address = models.TextField(blank=True, null=True)
    id_type = models.CharField(max_length=50, blank=True, null=True)
    id_number = models.CharField(max_length=100, blank=True, null=True)
    id_image_url = models.URLField(max_length=500, blank=True, null=True)
    selfie_url = models.URLField(max_length=500, blank=True, null=True)
    specialization = models.CharField(max_length=150, blank=True, null=True)
    experience_years = models.IntegerField(default=0)
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True)
    service_type = models.CharField(max_length=50, blank=True, null=True)

    class Meta:
        db_table = 'store_agent_requests'
        indexes = [
            models.Index(fields=['store', 'status']),
            models.Index(fields=['agent', 'status']),
            models.Index(fields=['-created_at']),
        ]
        unique_together = ('store', 'agent')

    def __str__(self):
        return f"{self.agent} -> {self.store.store_name} ({self.status})"


class AgentTestimonial(models.Model):
    """Ushuhuda kutoka Duka kwa Winga."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    agent = models.ForeignKey(Agent, on_delete=models.CASCADE, related_name='testimonials')
    store = models.ForeignKey(StoreEngine, on_delete=models.CASCADE, related_name='agent_testimonials')
    is_verified_store = models.BooleanField(default=False)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    comment = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'agent_testimonials'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['agent', '-created_at']),
            models.Index(fields=['store']),
            models.Index(fields=['rating']),
        ]

    def __str__(self):
        return f"Testimonial for {self.agent} from {self.store.store_name}"

class AgentReview(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    agent = models.ForeignKey(Agent, on_delete=models.CASCADE, related_name='reviews')
    user = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='agent_reviews')
    rating = models.IntegerField(default=5)
    comment = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'agent_reviews'
        unique_together = ('agent', 'user')

class Coupon(models.Model):
    DISCOUNT_TYPES = (
        ('percentage', 'Percentage'),
        ('fixed', 'Fixed Amount'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='coupons')
    code = models.CharField(max_length=50, unique=True)
    title = models.CharField(max_length=200, blank=True, default='')
    description = models.TextField(blank=True, default='')
    discount_type = models.CharField(max_length=20, choices=DISCOUNT_TYPES, default='percentage')
    discount_value = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    min_order_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    is_gift = models.BooleanField(default=False)
    is_used = models.BooleanField(default=False)
    used_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.code} - {self.user.full_name}"

class Favorite(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='favorites')
    product = models.ForeignKey(ProductsEngine, on_delete=models.CASCADE, related_name='favorited_by')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'product')