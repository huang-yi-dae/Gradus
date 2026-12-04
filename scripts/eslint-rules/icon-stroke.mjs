const iconStroke = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Enforce strokeWidth=2 for UI icons while allowing dynamic data-visualization strokes",
    },
    schema: [],
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== "JSXIdentifier" || !/^[A-Z]/.test(node.name.name)) return;
        const attribute = node.attributes.find(
          (item) => item.type === "JSXAttribute" && item.name.name === "strokeWidth",
        );
        if (!attribute?.value) return;

        let value;
        if (attribute.value.type === "Literal") value = attribute.value.value;
        else if (
          attribute.value.type === "JSXExpressionContainer" &&
          attribute.value.expression.type === "Literal"
        ) {
          value = attribute.value.expression.value;
        }

        if (value === undefined || Number(value) === 2) return;
        context.report({
          node: attribute,
          message: "UI 图标统一使用 strokeWidth={2}；动态数据可视化描边请使用 stroke 变量。",
        });
      },
    };
  },
};

export default iconStroke;
