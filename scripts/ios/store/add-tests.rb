# Adds the tests in this folder to the Xcode project that `expo prebuild` made.
require "xcodeproj"

project = Xcodeproj::Project.open("ios/NumBlitz.xcodeproj")
app = project.targets.find { |target| target.name == "NumBlitz" }
tests = project.new_target(:ui_test_bundle, "StoreTests", :ios, "16.4")
tests.add_dependency(app)
files = project.main_group.new_group("StoreTests", File.expand_path(__dir__))
tests.add_file_references([files.new_file("StoreTests.swift")])
tests.add_resources([files.new_file("Membership.storekit")])
tests.build_configurations.each do |configuration|
  configuration.build_settings.merge!(
    "GENERATE_INFOPLIST_FILE" => "YES",
    "PRODUCT_NAME" => "StoreTests",
    "PRODUCT_BUNDLE_IDENTIFIER" => "com.shanthatos.numblitz.storetests",
    "SWIFT_VERSION" => "5.0",
    "TEST_TARGET_NAME" => "NumBlitz",
  )
end
project.save

scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(app)
scheme.add_test_target(tests)
scheme.test_action.build_configuration = "Release"
scheme.save_as(project.path, "StoreTests")
