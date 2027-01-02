// The tool's own taps are slower than two thumbs. Touches must not overlap,
// because Apple's side then makes two of some.
const fs = require("fs");
const path = require("path");

const file = path.join(
  process.argv[2],
  "WebDriverAgentLib/Commands/FBTouchActionCommands.m",
);
const replace = (text, old, next) => {
  if (text.split(old).length !== 2) throw new Error(`Not there once: ${old}`);
  return text.replace(old, () => next);
};

let code = fs.readFileSync(file, "utf8");
code = replace(
  code,
  '#import "FBSession.h"\n',
  `#import "FBSession.h"
#import "FBXCTestDaemonsProxy.h"
#import "XCPointerEventPath.h"
#import "XCSynthesizedEventRecord.h"
`,
);
code = replace(
  code,
  "action:@selector(handlePerformW3CTouchActions:)],\n",
  `action:@selector(handlePerformW3CTouchActions:)],
    [[FBRoute POST:@"/numblitz/touches"] respondWithTarget:self action:@selector(handleTouches:)],
`,
);
code = replace(
  code,
  "#pragma mark - Commands\n",
  `#pragma mark - Commands

+ (id<FBResponsePayload>)handleTouches:(FBRouteRequest *)request
{
  XCSynthesizedEventRecord *record = [[XCSynthesizedEventRecord alloc] initWithName:@"Touches"
                                                               interfaceOrientation:UIInterfaceOrientationPortrait];
  for (NSDictionary *touch in (NSArray *)request.arguments[@"touches"]) {
    CGPoint point = CGPointMake([touch[@"x"] doubleValue], [touch[@"y"] doubleValue]);
    XCPointerEventPath *path = [[XCPointerEventPath alloc] initForTouchAtPoint:point
                                                                        offset:[touch[@"from"] doubleValue] / 1000];
    [path liftUpAtOffset:[touch[@"to"] doubleValue] / 1000];
    [record addPointerEventPath:path];
  }
  NSError *error;
  if (![FBXCTestDaemonsProxy synthesizeEventWithRecord:record error:&error]) {
    return FBResponseWithUnknownError(error);
  }
  return FBResponseWithOK();
}
`,
);
fs.writeFileSync(file, code);
