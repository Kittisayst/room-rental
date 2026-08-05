import { App, Button, Card, Form, Input, Skeleton, Space, Typography } from "antd";
import { useSiteConfig, useUpdateSiteConfig } from "../hooks/useLanding";
import { LocationPicker } from "../components/LocationPicker";

const { Title, Paragraph } = Typography;

interface WhatsAppFormValues {
  WhatsAppNumber: string;
}

interface LocationFormValues {
  LocationAddress: string;
  LocationHours: string;
  LocationQuery: string;
}

export function Settings() {
  const { message } = App.useApp();
  const [whatsAppForm] = Form.useForm<WhatsAppFormValues>();
  const [locationForm] = Form.useForm<LocationFormValues>();
  const config = useSiteConfig();
  const updateConfig = useUpdateSiteConfig();

  const onSubmitWhatsApp = async (values: WhatsAppFormValues) => {
    try {
      await updateConfig.mutateAsync(values);
      message.success("ບັນທຶກການຕັ້ງຄ່າສຳເລັດ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const onSubmitLocation = async (values: LocationFormValues) => {
    try {
      await updateConfig.mutateAsync(values);
      message.success("ບັນທຶກການຕັ້ງຄ່າສຳເລັດ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  return (
    <>
      <Title level={5} style={{ marginTop: 0 }}>
        ຕັ້ງຄ່າລະບົບ
      </Title>

      {config.isLoading ? (
        <div style={{ maxWidth: 480 }}>
          <Skeleton active paragraph={{ rows: 4 }} />
        </div>
      ) : (
        <Space orientation="vertical" size={16} style={{ width: "100%", maxWidth: 480 }}>
          <Card title="WhatsApp">
            <Paragraph type="secondary">
              ເບີ WhatsApp ນີ້ຈະຖືກໃຊ້ໃນໜ້າ landing page ສາທາລະນະ ເມື່ອລູກຄ້າກົດຕິດຕໍ່ສອບຖາມຫ້ອງ
            </Paragraph>
            <Form
              form={whatsAppForm}
              layout="vertical"
              onFinish={onSubmitWhatsApp}
              initialValues={{ WhatsAppNumber: config.data?.WhatsAppNumber }}
            >
              <Form.Item
                name="WhatsAppNumber"
                label="ເບີ WhatsApp"
                rules={[{ required: true, message: "ກະລຸນາລະບຸເບີ WhatsApp" }]}
              >
                <Input placeholder="ເຊັ່ນ 8562091234567 (ບໍ່ໃສ່ +, ບໍ່ໃສ່ຊ່ອງຫວ່າງ)" />
              </Form.Item>
              <Form.Item style={{ marginBottom: 0 }}>
                <Button type="primary" htmlType="submit" loading={updateConfig.isPending}>
                  ບັນທຶກ
                </Button>
              </Form.Item>
            </Form>
          </Card>

          <Card title="ສະຖານທີ່">
            <Paragraph type="secondary">
              ຂໍ້ມູນນີ້ຈະສະແດງຢູ່ສ່ວນ "ຫາພວກເຮົາໄດ້ຢູ່ໃສ" ໃນໜ້າ landing page
            </Paragraph>
            <Form
              form={locationForm}
              layout="vertical"
              onFinish={onSubmitLocation}
              initialValues={{
                LocationAddress: config.data?.LocationAddress,
                LocationHours: config.data?.LocationHours,
                LocationQuery: config.data?.LocationQuery,
              }}
            >
              <Form.Item name="LocationAddress" label="ທີ່ຢູ່">
                <Input.TextArea rows={2} placeholder="ບ້ານ..., ເມືອງ..., ແຂວງ..." />
              </Form.Item>
              <Form.Item name="LocationHours" label="ເວລາເປີດ">
                <Input placeholder="ເຊັ່ນ ຈັນ - ອາທິດ, 08:00 - 18:00" />
              </Form.Item>
              <Form.Item name="LocationQuery" label="ຈຸດແຜນທີ່">
                <LocationPicker />
              </Form.Item>
              <Form.Item style={{ marginBottom: 0 }}>
                <Button type="primary" htmlType="submit" loading={updateConfig.isPending}>
                  ບັນທຶກ
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </Space>
      )}
    </>
  );
}
