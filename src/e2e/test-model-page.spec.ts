import { test } from "./fixtures";

test.describe("test model page", () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.setupContext();
    await homePage.goto();
    await homePage.openFile("test-data/dataset.json");
  });

  test("initial state", async ({ dataSamplesPage, testModelPage }) => {
    const trainModelDialog = await dataSamplesPage.trainModel();
    await trainModelDialog.train();
    await testModelPage.expectOnPage();
    await testModelPage.expectDefaultCodeView();
  });

  test("edit in makecode", async ({ dataSamplesPage, testModelPage }) => {
    // Loads the MakeCode editor from makecode.calliope.cc.
    test.slow();
    const trainModelDialog = await dataSamplesPage.trainModel();
    await trainModelDialog.train();
    const makecodeEditor = await testModelPage.editInMakeCode();
    await makecodeEditor.closeTourDialog();
    await makecodeEditor.switchToJavaScript();
    await makecodeEditor.editJavaScript(
      "ml.onStart(ml.event.Active, function() { basic.showIcon(IconNames.House) })"
    );
    await makecodeEditor.back();
    await testModelPage.expectMLBlockVisible(["active"]);
  });
});
