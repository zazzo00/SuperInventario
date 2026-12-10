import os
import requests
import sys
import json
from datetime import datetime

class InventoryAPITester:
    def __init__(self, base_url=os.environ.get("API_URL", "http://localhost:8001/api")):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.inventory_id = None
        self.category_id = None
        self.item_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log_result(self, name, success, status_code=None, error_msg=None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - Passed (Status: {status_code})")
        else:
            self.failed_tests.append({"test": name, "error": error_msg, "status": status_code})
            print(f"❌ {name} - Failed (Status: {status_code}) - {error_msg}")

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                if files:
                    # Remove Content-Type for file uploads
                    del headers['Content-Type']
                    response = requests.post(url, data=data, files=files, headers=headers)
                else:
                    response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            
            if success:
                self.log_result(name, True, response.status_code)
                return True, response.json() if response.content else {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json().get('detail', 'No detail')
                    error_msg += f" - {error_detail}"
                except:
                    error_msg += f" - {response.text[:200]}"
                self.log_result(name, False, response.status_code, error_msg)
                return False, {}

        except Exception as e:
            self.log_result(name, False, None, str(e))
            return False, {}

    def test_health_check(self):
        """Test basic connectivity"""
        try:
            response = requests.get(f"{self.base_url.replace('/api', '')}/", timeout=10)
            success = response.status_code in [200, 404]  # 404 is OK if no root route
            self.log_result("Health Check", success, response.status_code)
            return success
        except Exception as e:
            self.log_result("Health Check", False, None, str(e))
            return False

    def test_register_new_user(self):
        """Test user registration with unique email"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        test_user = {
            "name": f"Test User {timestamp}",
            "email": f"testuser{timestamp}@example.com",
            "password": "testpass123"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_login_existing_user(self):
        """Test login with existing test user"""
        login_data = {
            "email": "test@example.com",
            "password": "test123"
        }
        
        success, response = self.run_test(
            "User Login (Existing User)",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_get_user_profile(self):
        """Test getting user profile"""
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_create_inventory(self):
        """Test creating a new inventory"""
        inventory_data = {
            "name": f"Test Inventory {datetime.now().strftime('%H%M%S')}",
            "description": "Test inventory for API testing",
            "icon": "Package"
        }
        
        success, response = self.run_test(
            "Create Inventory",
            "POST",
            "inventories",
            200,
            data=inventory_data
        )
        
        if success and 'id' in response:
            self.inventory_id = response['id']
            return True
        return False

    def test_get_inventories(self):
        """Test getting user inventories"""
        success, response = self.run_test(
            "Get Inventories",
            "GET",
            "inventories",
            200
        )
        return success

    def test_get_inventory_detail(self):
        """Test getting inventory by ID"""
        if not self.inventory_id:
            self.log_result("Get Inventory Detail", False, None, "No inventory ID available")
            return False
            
        success, response = self.run_test(
            "Get Inventory Detail",
            "GET",
            f"inventories/{self.inventory_id}",
            200
        )
        return success

    def test_update_inventory(self):
        """Test updating inventory"""
        if not self.inventory_id:
            self.log_result("Update Inventory", False, None, "No inventory ID available")
            return False
            
        update_data = {
            "name": "Updated Test Inventory",
            "description": "Updated description"
        }
        
        success, response = self.run_test(
            "Update Inventory",
            "PUT",
            f"inventories/{self.inventory_id}",
            200,
            data=update_data
        )
        return success

    def test_create_category(self):
        """Test creating a category"""
        if not self.inventory_id:
            self.log_result("Create Category", False, None, "No inventory ID available")
            return False
            
        category_data = {
            "name": "Test Category",
            "color": "#4F46E5"
        }
        
        success, response = self.run_test(
            "Create Category",
            "POST",
            f"inventories/{self.inventory_id}/categories",
            200,
            data=category_data
        )
        
        if success and 'id' in response:
            self.category_id = response['id']
            return True
        return False

    def test_get_categories(self):
        """Test getting categories"""
        if not self.inventory_id:
            self.log_result("Get Categories", False, None, "No inventory ID available")
            return False
            
        success, response = self.run_test(
            "Get Categories",
            "GET",
            f"inventories/{self.inventory_id}/categories",
            200
        )
        return success

    def test_create_item(self):
        """Test creating an item"""
        if not self.inventory_id or not self.category_id:
            self.log_result("Create Item", False, None, "No inventory ID or category ID available")
            return False
            
        item_data = {
            "name": "Test Item",
            "category_id": self.category_id,
            "description": "Test item description",
            "quantity": 5,
            "price": 29.99,
            "notes": "Test notes"
        }
        
        success, response = self.run_test(
            "Create Item",
            "POST",
            f"inventories/{self.inventory_id}/items",
            200,
            data=item_data
        )
        
        if success and 'id' in response:
            self.item_id = response['id']
            return True
        return False

    def test_get_items(self):
        """Test getting items"""
        if not self.inventory_id:
            self.log_result("Get Items", False, None, "No inventory ID available")
            return False
            
        success, response = self.run_test(
            "Get Items",
            "GET",
            f"inventories/{self.inventory_id}/items",
            200
        )
        return success

    def test_get_item_detail(self):
        """Test getting item by ID"""
        if not self.inventory_id or not self.item_id:
            self.log_result("Get Item Detail", False, None, "No inventory ID or item ID available")
            return False
            
        success, response = self.run_test(
            "Get Item Detail",
            "GET",
            f"inventories/{self.inventory_id}/items/{self.item_id}",
            200
        )
        return success

    def test_update_item(self):
        """Test updating item"""
        if not self.inventory_id or not self.item_id:
            self.log_result("Update Item", False, None, "No inventory ID or item ID available")
            return False
            
        update_data = {
            "name": "Updated Test Item",
            "quantity": 10,
            "price": 39.99
        }
        
        success, response = self.run_test(
            "Update Item",
            "PUT",
            f"inventories/{self.inventory_id}/items/{self.item_id}",
            200,
            data=update_data
        )
        return success

    def test_get_stats(self):
        """Test getting dashboard stats"""
        success, response = self.run_test(
            "Get Stats",
            "GET",
            "stats",
            200
        )
        return success

    def test_delete_operations(self):
        """Test delete operations in proper order"""
        success_count = 0
        
        # Delete item first
        if self.inventory_id and self.item_id:
            success, _ = self.run_test(
                "Delete Item",
                "DELETE",
                f"inventories/{self.inventory_id}/items/{self.item_id}",
                200
            )
            if success:
                success_count += 1
        
        # Delete category second
        if self.inventory_id and self.category_id:
            success, _ = self.run_test(
                "Delete Category",
                "DELETE",
                f"inventories/{self.inventory_id}/categories/{self.category_id}",
                200
            )
            if success:
                success_count += 1
        
        # Delete inventory last
        if self.inventory_id:
            success, _ = self.run_test(
                "Delete Inventory",
                "DELETE",
                f"inventories/{self.inventory_id}",
                200
            )
            if success:
                success_count += 1
                
        return success_count == 3

    def run_all_tests(self):
        """Run all API tests"""
        print("🧪 Starting Inventory API Tests...")
        print(f"🌐 Base URL: {self.base_url}")
        print("=" * 60)

        # Test sequence
        test_sequence = [
            ("Health Check", self.test_health_check),
            ("New User Registration", self.test_register_new_user),
            ("User Profile", self.test_get_user_profile),
            ("Create Inventory", self.test_create_inventory),
            ("Get Inventories", self.test_get_inventories),
            ("Get Inventory Detail", self.test_get_inventory_detail),
            ("Update Inventory", self.test_update_inventory),
            ("Create Category", self.test_create_category),
            ("Get Categories", self.test_get_categories),
            ("Create Item", self.test_create_item),
            ("Get Items", self.test_get_items),
            ("Get Item Detail", self.test_get_item_detail),
            ("Update Item", self.test_update_item),
            ("Get Stats", self.test_get_stats),
            ("Delete Operations", self.test_delete_operations),
        ]

        for test_name, test_func in test_sequence:
            try:
                test_func()
            except Exception as e:
                self.log_result(test_name, False, None, f"Exception: {str(e)}")

        # Try existing user login as backup
        if not self.token:
            print("\n🔄 Trying existing user login as backup...")
            self.test_login_existing_user()

        # Print final results
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"📈 Success Rate: {success_rate:.1f}%")
        
        if self.failed_tests:
            print("\n❌ Failed Tests:")
            for failed in self.failed_tests:
                print(f"   • {failed['test']}: {failed['error']}")
        
        return self.tests_passed, self.tests_run, self.failed_tests

def main():
    tester = InventoryAPITester()
    passed, total, failed = tester.run_all_tests()
    return 0 if passed == total else 1

if __name__ == "__main__":
    sys.exit(main())