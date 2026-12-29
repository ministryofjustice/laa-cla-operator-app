import { expect } from "chai";
import sinon from "sinon";
import type { Session } from "express-session";
import type { EffectFunctionContext } from "@ministryofjustice/hmpps-forge/core/authoring";

import {
  buildDiversityData,
  handleDiversityStep,
  handleSkipDiversityStep,
} from "#src/journeys/helpers/diversityHelpers.js";
import { CaseDetails } from "#types/api-types.js";

describe("diversityHelpers", () => {
  it("build diversity data - no data", () => {
    const getPostData = sinon.stub().returns(undefined);
    const context = {
      getPostData,
    } as unknown as EffectFunctionContext;
    const session = {} as unknown as Session;
    const _case = {} as unknown as CaseDetails;
    const data = buildDiversityData(context, session, _case);
    expect(data).to.deep.equal({
      gender: undefined,
      ethnicity: undefined,
      disability: undefined,
      question: "gender",
    });
  });

  it("build diversity data - from post", () => {
    const getPostData = sinon.stub();
    getPostData.withArgs("gender").returns("Male");
    getPostData.withArgs("question").returns("gender");
    const context = {
      getPostData,
    } as unknown as EffectFunctionContext;
    const session = {} as unknown as Session;
    const _case = {} as unknown as CaseDetails;
    const data = buildDiversityData(context, session, _case);
    expect(data).to.deep.equal({
      gender: "Male",
      ethnicity: undefined,
      disability: undefined,
      question: "gender",
    });
  });

  it("build diversity data - from session", () => {
    const getPostData = sinon.stub().returns(undefined);
    const context = {
      getPostData,
    } as unknown as EffectFunctionContext;
    const session = {
      forms: {
        diversity: {
          "TX-01-02-03-04": {
            gender: "Male",
            ethnicity: "Mixed Other",
            disability: "Yes",
            question: "review",
          },
        },
      },
    } as unknown as Session;
    const _case = { reference: "TX-01-02-03-04" } as unknown as CaseDetails;
    const data = buildDiversityData(context, session, _case);
    expect(data).to.deep.equal({
      gender: "Male",
      ethnicity: "Mixed Other",
      disability: "Yes",
      question: "review",
    });
  });

  it("skipping question", () => {
    const getPostData = sinon.stub();
    getPostData.withArgs("question").returns("gender");
    const context = {
      getPostData,
    } as unknown as EffectFunctionContext;
    const data = {};
    handleSkipDiversityStep(context, data);
    expect(data).to.have.property("gender", "Question skipped");
  });

  it("handle gender diversity step", () => {
    const getPostData = sinon.stub();
    getPostData.withArgs("question").returns("gender");
    getPostData.withArgs("gender").returns("Male");
    const context = {
      getPostData,
    } as unknown as EffectFunctionContext;
    const data = {};
    handleDiversityStep(context, data);
    expect(data).to.deep.equal({ question: "ethnicity" });
  });

  it("handle ethnicity diversity step", () => {
    const getPostData = sinon.stub();
    getPostData.withArgs("question").returns("ethnicity");
    getPostData.withArgs("ethnicity").returns("Mixed Other");
    const context = {
      getPostData,
    } as unknown as EffectFunctionContext;
    const data = {};
    handleDiversityStep(context, data);
    expect(data).to.deep.equal({ question: "disability" });
  });

  it("handle disability diversity step", () => {
    const getPostData = sinon.stub();
    getPostData.withArgs("question").returns("disability");
    getPostData.withArgs("disability").returns("Yes");
    const context = {
      getPostData,
    } as unknown as EffectFunctionContext;
    const data = {};
    handleDiversityStep(context, data);
    expect(data).to.deep.equal({ question: "review" });
  });
});
