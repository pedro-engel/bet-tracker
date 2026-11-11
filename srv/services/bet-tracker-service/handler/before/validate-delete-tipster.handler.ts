import EntityDeleteValidation from '../../business-rules/entity-delete-validation';

const ValidateDeleteTipsterHandler = {
  // Delegates tipster delete validation to the business rule
  async validate(id: string): Promise<void> {
    await EntityDeleteValidation.validateTipsterDelete(id);
  },
};

export default ValidateDeleteTipsterHandler;
