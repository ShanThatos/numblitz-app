# Makes a small Xcode project around the tests in this folder, which builds in a minute.
require "xcodeproj"

project = Xcodeproj::Project.new("build/store/Store.xcodeproj")
files = project.main_group.new_group("Store", File.expand_path(__dir__))

app = project.new_target(:application, "NumBlitz", :ios, "16.4")
app.add_file_references([files.new_file("StandIn.swift")])
tests = project.new_target(:ui_test_bundle, "StoreTests", :ios, "16.4")
tests.add_dependency(app)
tests.add_file_references([files.new_file("StoreTests.swift")])
tests.add_resources([files.new_file("Membership.storekit")])

{
  app => { "PRODUCT_BUNDLE_IDENTIFIER" => "com.shanthatos.numblitz" },
  tests => {
    "PRODUCT_BUNDLE_IDENTIFIER" => "com.shanthatos.numblitz.storetests",
    "TEST_TARGET_NAME" => app.name,
  },
}.each do |target, settings|
  target.build_configurations.each do |configuration|
    configuration.build_settings.merge!(
      "GENERATE_INFOPLIST_FILE" => "YES",
      "PRODUCT_NAME" => target.name,
      "SWIFT_VERSION" => "5.0",
      **settings,
    )
  end
end
project.save

scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(app)
scheme.add_test_target(tests)
scheme.save_as(project.path, "StoreTests")
